---
title: "Argon2d、Argon2i 与 Argon2id 深度解析：OWASP 最低门槛与 100–300 ms 实战调优"
description: "依据 RFC 9106 与 OWASP Password Storage Cheat Sheet，全面对比 Argon2d、Argon2i、Argon2id 三种变体的内存寻址与抗侧信道特性，并详解新系统直接采用 Argon2id、选项 A（46 MiB, t=1, p=1）与选项 B（19 MiB, t=2, p=1）最低门槛、100–300 ms 目标主机调优与并发内存预算。"
pubDate: 2026-12-06T21:49:51+01:00
category: "Security"
tags: ["Argon2", "Argon2id", "OWASP", "Password Hashing", "Cryptography", "Authentication", "RFC 9106"]
keywords: ["Argon2id", "Argon2d", "Argon2i", "RFC 9106", "OWASP 密码存储规范", "内存困难哈希", "身份认证安全", "应用安全", "DevSecOps", "安全架构师"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "Argon2d、Argon2i 与 Argon2id 技术封面图，包含 OWASP 官方标志、选项 A（46 MiB, t=1, p=1）、选项 B（19 MiB, t=2, p=1）与 100–300 ms 登录验证调优目标"
---

# Argon2d、Argon2i 与 Argon2id 深度解析：OWASP 最低门槛与 100–300 ms 实战调优

在密码存储场景中，攻击者面对泄露的密码哈希库时，使用的往往不是普通 CPU，而是拥有数千个流处理器的 GPU 集群、FPGA 或专用 ASIC。传统的快速哈希（如 SHA-256、SHA-512）设计初衷是追求极致吞吐率，哪怕加上 Salt，在现代 GPU 上每秒仍可暴力枚举数十亿次；即便是 PBKDF2-HMAC-SHA256 这类迭代型密钥派生函数（KDF），由于几乎不占用片外内存，攻击者也能在极小的硅片面积上并行复制大量计算核心，大幅压低单次尝试成本。真正能够有效拉高攻击边际成本的，是要求每次计算都必须分配并频繁随机访问数十 MiB 内存的**内存困难函数（Memory-Hard Function, MHF）**——其中，2015 年 Password Hashing Competition（PHC）冠军算法 **Argon2**（后标准化为 **RFC 9106**）正是当前业界与 OWASP 推荐的核心基石。

<p class="mfig-source-note"><strong>权威一手参考资料：</strong><a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Password Storage Cheat Sheet</a> · <a href="https://www.rfc-editor.org/rfc/rfc9106" target="_blank" rel="noopener noreferrer">RFC 9106: Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications</a> · <a href="https://github.com/P-H-C/phc-winner-argon2" target="_blank" rel="noopener noreferrer">P-H-C/phc-winner-argon2</a> · <a href="https://www.password-hashing.net/" target="_blank" rel="noopener noreferrer">Password Hashing Competition (PHC)</a></p>

## 1. 内存困难函数架构（RFC 9106）

理解 Argon2d、Argon2i 与 Argon2id 的安全差异，必须先从 RFC 9106 定义的二维内存矩阵与块填充机制说起。Argon2 将用户分配的内存划分为若干个大小为 **1024 字节（1 KiB）** 的基本块 `B[i][j]`，整个矩阵的几何结构由三个核心参数共同决定：

- **内存大小 `m`（单位 KiB）：** 算法首先将 `m` 向下对齐为 `4 * p` 的最大整数倍，得到实际工作块数 `m' = 4 * p * floor(m / (4 * p))`。
- **并行度 `p`（Lanes / 行数）：** 矩阵共有 `p` 条相互独立的并行通道（Lane），下标 `i` 范围为 `0` 到 `p - 1`。
- **列数 `q = m' / p`：** 每条通道包含 `q` 个 1024 字节块；同时，整个矩阵在纵向上被均匀切分为 **`SL = 4` 个垂直切片（Slices）**，每个切片在每条通道内包含 `q / 4` 个连续块（称为一个 Segment）。

在正式填充内存之前，Argon2 会先利用 **BLAKE2b** 对密码 `P`、盐值 `S`、可选密钥 `K`、关联数据 `X` 以及版本/变体/参数元数据计算一个 64 字节初始摘要 `H_0`。随后，再通过可变长扩展函数 `H'`（内部同样基于 BLAKE2b）将 `H_0` 扩展为每条通道最初的两个 1024 字节种子块 `B[i][0]` 与 `B[i][1]`。

<figure class="mfig">
  <img src="/images/argon2-owasp/fig01-argon2-memory-filling-official.avif" alt="Argon2 官方规范中的 BLAKE2b 初始化、矩阵块引用与压缩函数 G 填充示意图" width="1200" height="640" loading="lazy" decoding="async" />
  <figcaption>图 1：RFC 9106 / PHC 官方架构图——从 BLAKE2b 初始摘要 H₀ 生成每条通道的首两个块，并由压缩函数 G 依据前驱块与伪随机引用块迭代填充整个二维内存矩阵。来源：P-H-C/phc-winner-argon2 官方规格文档。</figcaption>
</figure>

随后的每一个块 `B[i][j]`，都由压缩函数 **`G`** 接收两个 1024 字节输入块计算得到：第一个输入是同通道的紧邻前驱块 `B[i][j - 1]`（首轮首块或回绕时取 `q - 1`）；第二个输入则是通过伪随机索引公式选出的参考块 `B[i'][j']`（可能来自当前通道，也可能跨通道引用）。当 `t >= 2` 进行多轮遍历（Passes `r = 1 .. t - 1`）时，新计算出的块会与该位置原有的旧块执行按位异或（XOR）写回，从而防止仅保留单轮切片的投机优化。

压缩函数 `G` 内部基于修改版 BLAKE2b 轮函数（称为 **BlaMka**），以 64 位寄存器运算为核心，对 1024 字节输入（先按行、再按列）执行两轮混合置乱。完成全部 `t` 轮、`SL = 4` 个切片的填充后，算法将所有通道的最后一个块 `B[0][q-1] XOR B[1][q-1] XOR ... XOR B[p-1][q-1]` 异或聚合，再经 `H'` 输出指定长度（通常为 32 字节）的最终派生标签 `Tag`。

<figure class="mfig">
  <img src="/images/argon2-owasp/fig02-argon2-parallel-slices-official.avif" alt="Argon2 四切片并行同步屏障与跨通道块引用示意图" width="1200" height="511" loading="lazy" decoding="async" />
  <figcaption>图 2：Argon2 并行切片同步机制——在单个切片（Slice）内，p 条通道可独立并发计算；跨切片边界时设置同步屏障，允许后续切片安全引用其他通道已完成的内存块。来源：P-H-C/phc-winner-argon2 官方规格文档。</figcaption>
</figure>

由于同一个切片内不同通道之间互不依赖，`p` 个线程可以在每个切片内满载并行；而当进入下一个切片时，所有通道通过同步屏障对齐，使后续切片能够引用其他通道已经写好的块。这种设计既保证了多核可扩展性，又确保所有内存通道在密码学上强耦合。

### 为什么密码哈希应选 Argon2 而非 SHA-3？

在工程实践中，一个常见误区是认为“把 SHA-256 换成更现代的 SHA-3（Keccak / FIPS 202），再加上 Salt 或迭代多次”就足以安全存储用户密码。事实上，即便直接采用原始加盐 SHA-3，乃至迭代型 `PBKDF2-HMAC-SHA3`，在密码哈希场景下依然存在结构性短板：

- **设计目标本质不同：** SHA-3（FIPS 202 / Keccak）是面向通用密码学的**高速加密哈希函数**，核心追求是高吞吐量与极小硬件面积——其海绵结构（Sponge Construction）内部仅维护 **1,600-bit（200 字节）** 状态，完全可以常驻在 CPU 寄存器中。它非常适合文件完整性校验、数字签名、Merkle 树与高熵密钥派生，而非用来保护低熵的人类密码。
- **内存困难性 vs. 纯寄存器计算：** SHA-3 的轮函数以纯位逻辑运算（`XOR`、`AND`、`NOT` 与位旋转）为主，计算过程几乎不访问外部内存，攻击者可以在 GPU、FPGA 与专用 ASIC 上以极低面积并行堆叠大量流水线，进行高速暴力枚举。相反，Argon2 强制每次哈希分配并随机读写数十 MiB 内存（按 OWASP 最低标准为 `19–46 MiB`），直接将攻击瓶颈从“算力”拉向“芯片 SRAM/HBM 面积与内存带宽”。
- **即使叠加迭代次数（或 `PBKDF2-HMAC-SHA3`）仍不够：** 哪怕将 SHA-3 或 `PBKDF2-HMAC-SHA3` 重复执行数十万次，其本质依然只是**计算受限（compute-bound）**而非**内存受限（memory-hard）**，无法缩小防御者通用 CPU 与攻击者专用并行硬件之间的算力代差。Argon2 则依据 RFC 9106 原生提供独立可调的 `m`（内存）、`t`（时间）与 `p`（并行度），并内置 Salt、Pepper（Secret Key `K`）与关联数据（Associated Data `X`）输入字段，无需额外拼装封装即可满足现代认证系统的防御需求。

| 对比维度 | SHA-3（FIPS 202 / Keccak） | Argon2id（RFC 9106） |
| :--- | :--- | :--- |
| **设计定位** | 通用高速加密哈希函数 | 密码哈希与内存困难函数（MHF） |
| **单次状态/内存需求** | 极小（仅 200 字节 / 1,600-bit 寄存器状态） | 数十 MiB（OWASP 最低 `19–46 MiB`） |
| **抗 GPU / ASIC 能力** | 弱（纯位运算，极易硬件并行流水线化） | 强（受限于片上 SRAM / HBM 面积与访存带宽） |
| **独立内存成本参数** | 无（即使迭代或配合 PBKDF2 仍仅计算受限） | 原生支持独立 `m`（内存）、`t`（时间）、`p`（并行度） |
| **原生 Salt 与 Pepper 支持** | 无（需手动拼接或借助 HMAC / PBKDF2） | 原生内置 Salt `S`、Secret Key `K`（Pepper）与 `X` |
| **适用场景** | 文件校验、数字签名、高熵密钥派生 | 用户密码存储、低熵凭证派生 |

## 2. Argon2d、Argon2i 与 Argon2id 差异对比

RFC 9106 定义了三种变体，它们共享完全相同的 BLAKE2b 初始化、`H'` 扩展和 `G` 压缩函数，**唯一本质区别在于计算参考块索引 `(i', j')` 的寻址方式（以及对应的类型标识 `y`）**：

| 特性维度 | Argon2d (`y = 0`) | Argon2i (`y = 1`) | Argon2id (`y = 2`) |
| :--- | :--- | :--- | :--- |
| **内存寻址模式** | 数据相关寻址（Data-dependent） | 数据无关寻址（Data-independent） | 混合寻址（Hybrid：前半首轮用 2i，其余用 2d） |
| **索引生成方式** | 直接读取前驱块内容推导 `(i', j')` | 独立运行 `G` 对计数器块生成索引 | 首轮 `sl = 0, 1` 用 2i；`sl = 2, 3` 及 `r >= 1` 用 2d |
| **抗 GPU / ASIC TMTO 能力** | **最强**（无法提前预知访问路径） | **较弱**（`t=1, 2` 时易受时间-内存权衡攻击） | **强**（`t >= 2` 时 TMTO 开销约 ~1.33x，`t = 1` 约 ~2.1x） |
| **抗缓存侧信道（Cache-Timing）** | **弱**（访存地址依赖密码派生数据） | **强**（访存序列完全独立于密码） | **强**（首轮前两个切片已充分混淆密码信息） |
| **典型适用场景** | 加密货币挖矿、完全离线无共享环境 | 对侧信道极度敏感的特殊隔离场景 | **所有通用 Web 登录、API 认证与新系统默认首选** |

### Argon2d (`y = 0`)：极致抗 GPU，但存在侧信道隐患

**Argon2d** 采用纯粹的**数据相关寻址（Data-dependent addressing）**：每一步的参考块坐标直接从前驱块 `B[i][j - 1]` 的前 64 位提取。因为攻击者在真正算完前一步之前，完全无法预测接下来要读取哪一块内存，所以极难通过丢弃部分内存、按需重算的方式来节省显存（即时间-内存权衡攻击，TMTO）。然而，正因为访存地址直接依赖与用户密码强相关的内部状态，若代码运行在共享 CPU 缓存的多租户云主机或同机恶意进程旁，攻击者可能通过缓存计时（Cache-Timing）侧信道观测到访存轨迹，进而反推密码特征。

### Argon2i (`y = 1`)：免疫侧信道，但对低迭代次数更脆弱

**Argon2i** 采用纯粹的**数据无关寻址（Data-independent addressing）**：它不读取前驱块数据，而是以 `(r, l, sl, index_counter)` 为输入单独调用压缩函数 `G` 生成伪随机索引序列。无论输入什么密码，内存访问序列都是固定且公开可预测的。这彻底消除了基于访存地址的缓存计时侧信道风险，但也给了离线破解者可乘之机——攻击者可以提前分析整个访存图并实施高效 TMTO 攻击。因此，RFC 9106 与 OWASP 均明确指出：**如果使用 Argon2i，绝不能只设 `t = 1` 或 `t = 2`**，至少需要 `t >= 3` 才能抵消其较低的 TMTO 门槛。

### Argon2id (`y = 2`)：兼具两者优势的混合标准

**Argon2id** 巧妙地在第一轮（Pass `r = 0`）的前半程与后半程之间划出分界线：

- 在 **第一轮的前两个切片（`r = 0, sl = 0, 1`）**：使用 **Argon2i** 的数据无关寻址。此时内存中尚未写入完整混合后的状态，数据无关寻址能保护初始密码特征免受缓存计时侧信道窥探；同时，经过整整半轮（`m' / 2` 个块）的充分扩散后，密码的原始结构已经被高度混淆。
- 在 **第一轮的后两个切片（`r = 0, sl = 2, 3`）以及全部后续轮次（`r >= 1`）**：切换为 **Argon2d** 的数据相关寻址。此时攻击者即使能够观测到后续访存轨迹，也无法从中提取有效密码信息，同时系统获得了接近 Argon2d 的强大抗 TMTO 能力（根据 RFC 9106 分析，在 `t >= 2` 时攻击者节省内存的时间惩罚因子约 **~1.33x**，而在 `t = 1` 时约 **~2.1x**）。

<figure class="mfig">
  <img src="/images/argon2-owasp/fig03-argon2d-vs-argon2i-vs-argon2id.svg" alt="Argon2d、Argon2i 与 Argon2id 三种变体在首轮四切片与后续轮次的寻址模式切换对比图" width="960" height="440" loading="lazy" decoding="async" />
  <figcaption>图 3：Argon2d、Argon2i 与 Argon2id 寻址机制对比——Argon2id 在首轮前两个切片（sl=0, 1）采用数据无关的 2i 寻址抵御侧信道，随后自 sl=2 及后续轮次全面切换为数据相关的 2d 寻址最大化抗 TMTO 强度。</figcaption>
</figure>

## 3. OWASP Password Storage Cheat Sheet：选项 A、选项 B 与 100–300 ms 调优

依据最新的 **OWASP Password Storage Cheat Sheet** 与 **RFC 9106** 建议：**所有新开发的系统都应直接采用 `Argon2id`**，不再在新项目中选用 `Argon2i`、`PBKDF2` 或 `bcrypt`（除非受限于遗留合规要求）。

### OWASP 最低安全门槛与等效梯度

OWASP 为 `Argon2id` 给出了明确的生产环境**最低配置门槛**，二者在综合安全强度上处于同一基准线，分别适配“内存充裕”与“内存受限”两类服务端拓扑：

- **选项 A（内存优先）：`m = 47104`（46 MiB）、`t = 1`、`p = 1`**
  - 适合拥有充足 RAM 的独立认证服务或高配节点。单次仅需 1 轮遍历即可拉高 46 MiB 的显存墙，对 GPU 并行极具威慑力。
- **选项 B（轻量内存优先）：`m = 19456`（19 MiB）、`t = 2`、`p = 1`**
  - 适合内存配额较紧凑的容器化微服务（如 512 MiB–1 GiB RAM 的 Pod）或并发登录较高的入口网关。通过将迭代次数提升至 `t = 2`，在内存减半的同时保持等效抗破解强度。

如果部署环境连 19 MiB 也难以承受，OWASP 还提供了一组等效降级梯度（以更多 CPU 时间换取更低内存），但同时明确警告：**在任何情况下都不要将 `t = 1` 或 `t = 2` 用于 `Argon2i`**：

| 配置档位 | 变体 | 内存 `m`（KiB / MiB） | 迭代次数 `t` | 并行度 `p` | 适用说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **选项 A（推荐最低）** | `Argon2id` | `47104` KiB（46 MiB） | `1` | `1` | 内存充裕环境的首选基准线 |
| **选项 B（推荐最低）** | `Argon2id` | `19456` KiB（19 MiB） | `2` | `1` | 内存受限或高并发服务的均衡基准线 |
| **等效梯度 3** | `Argon2id` | `12288` KiB（12 MiB） | `3` | `1` | 低内存节点最低可接受配置 |
| **等效梯度 4** | `Argon2id` | `9216` KiB（9 MiB） | `4` | `1` | 极低内存环境；CPU 耗时明显上升 |
| **等效梯度 5** | `Argon2id` | `7168` KiB（7 MiB） | `5` | `1` | 最低容忍底线；不建议新系统再低于此值 |

### 为什么 Web 服务器通常应保持 `p = 1`？

许多开发者会误以为服务器有 8 核或 16 核 CPU，就应该把 `p` 设成 `4` 或 `8`。实际上，在 Web 认证服务中**通常应将 `p` 固定为 `1`**。原因是：单次登录请求若占用 4 条线程（`p = 4`），虽然能把单次计算延迟压缩一些，但在并发登录高峰期会导致大量线程池互相抢占核心与上下文切换，反而拉低整体每秒认证吞吐量（Requests/sec）。让每个请求以 `p = 1` 独占 1 个核、由 OS 调度器同时处理多个独立登录请求，才能实现最高的集群吞吐率。

### 100–300 ms 目标主机实测调优与并发内存预算

OWASP 明确指出，上述参数只是**最低起点（Minimum）**，而非上限。工程上正确的调优流程是在**实际生产目标主机**上进行基准测试：

1. 先从 **选项 A（46 MiB, `t=1`, `p=1`）** 或 **选项 B（19 MiB, `t=2`, `p=1`）** 起步，测量单次 `Argon2id` 计算耗时。
2. 在不超过目标主机并发内存预算的前提下，逐步调高 `m`（或增加 `t`），直到**目标主机单次登录验证稳定落在 100–300 ms 区间**——这个区间既能让人类用户几乎无感（登录总响应仍在舒适范围内），又能将单核暴力破解成本最大化；同时切记单次哈希计算**不应超过 1 秒**，以免引发请求超时或放大拒绝服务（DoS）风险。
3. 计算并发峰值内存上限：**`Peak RAM = concurrent_logins × m`**。举例而言，若入口网关允许最多 **20 个并发登录**同时执行：
   - 采用选项 A（46 MiB）时，并发密码哈希峰值内存为 `20 × 46 MiB = 920 MiB`；
   - 采用选项 B（19 MiB）时，并发峰值内存仅为 `20 × 19 MiB = 380 MiB`。

因此，在 Docker / Kubernetes 中配置容器 `mem_limit` 时，必须把这部分瞬时堆内存叠加到应用程序基础常驻内存之上；更重要的是，**必须在认证入口设置并发信号量（Semaphore）或限流队列**（例如单实例限制最大同时哈希数不超过 CPU 核心数或内存配额除以 `m`），防止恶意高频登录请求把容器打到 OOMKilled。

<figure class="mfig">
  <img src="/images/argon2-owasp/fig04-owasp-options-and-ram-budget.svg" alt="OWASP Argon2id 选项 A 与选项 B 最低门槛、等效梯度及 20 并发登录内存预算对比图" width="960" height="430" loading="lazy" decoding="async" />
  <figcaption>图 4：OWASP 最低门槛与并发内存预算模型——选项 A（46 MiB, t=1, p=1）在 20 并发下需预留 920 MiB 峰值 RAM，选项 B（19 MiB, t=2, p=1）仅需 380 MiB；线上应结合信号量限流，并将目标主机单次耗时调优至 100–300 ms。</figcaption>
</figure>

## 4. PHC 字符串格式、Salt、Pepper 与多语言实现示例

### 标准 PHC 字符串格式与关键安全实践

密码哈希结果必须以自描述的 **PHC（Password Hashing Competition）标准字符串格式** 持久化到数据库中，以便未来平滑升级参数：

```text
$argon2id$v=19$m=47104,t=1,p=1$<base64-salt-no-padding>$<base64-hash-no-padding>
```

其中各字段含义如下：
- `argon2id`：变体标识（`argon2d` / `argon2i` / `argon2id`）。
- `v=19`：RFC 9106 对应的规范版本号（`0x13` = 十进制 `19`）。
- `m=47104,t=1,p=1`：实际使用的内存（KiB）、轮数与并行度。
- `<salt>` 与 `<hash>`：采用无填充（no-padding）Base64 编码的盐值与派生标签。

落地时还需严格遵守三项实践：
1. **16 字节 CSPRNG 随机 Salt 与 32 字节输出标签：** 每次创建或重置密码时，必须调用操作系统密码学安全伪随机数生成器（如 `/dev/urandom`、`crypto/rand`、`os.urandom`）生成至少 **16 字节（128 bit）** 唯一盐值，并将输出标签长度设为 **32 字节（256 bit）**。
2. **可选的 Pepper 机制：** 若面临数据库只读 SQL 注入或备份泄露威胁，可将应用层秘钥（Pepper）存放在独立于数据库的 KMS/环境变量中——既可在送入 Argon2 前用 `HMAC-SHA256(pepper, password)` 预处理，也可直接传入 RFC 9106 原生支持的秘密参数 `K`（Secret key）。
3. **登录后透明无感升级（Transparent Re-hash）：** 当用户成功通过旧参数（如旧版 `bcrypt` 或低配 `Argon2id`）的密码校验时，服务端此时恰好持有明文密码，应立即在后台使用最新的目标参数（如 100–300 ms 调优后的 `Argon2id`）重新计算哈希并覆盖数据库记录，无需强制用户改密。

### 多语言生产级实现示例

以下四段代码均以 **OWASP 选项 A（`m = 47104`, `t = 1`, `p = 1`）** 为基准演示（若部署在内存紧凑的容器环境，可直接将 `m` 调整为 `19456`、`t` 调整为 `2`；在目标主机实测若耗时低于 100 ms，则向上调高 `m` 或 `t`）。

#### Go (`golang.org/x/crypto/argon2`)

```go
package auth

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"
	"strings"

	"golang.org/x/crypto/argon2"
)

const (
	argonMemory uint32 = 47104 // 46 MiB (OWASP Option A)
	argonTime   uint32 = 1
	argonThreads uint8 = 1
	saltLen            = 16
	keyLen      uint32 = 32
)

func HashPassword(password string) (string, error) {
	salt := make([]byte, saltLen)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	hash := argon2.IDKey([]byte(password), salt, argonTime, argonMemory, argonThreads, keyLen)
	b64Salt := base64.RawStdEncoding.EncodeToString(salt)
	b64Hash := base64.RawStdEncoding.EncodeToString(hash)
	return fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s",
		argon2.Version, argonMemory, argonTime, argonThreads, b64Salt, b64Hash), nil
}

func VerifyPassword(password, encoded string) (bool, error) {
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[1] != "argon2id" {
		return false, errors.New("invalid argon2id PHC format")
	}
	var version int
	if _, err := fmt.Sscanf(parts[2], "v=%d", &version); err != nil || version != argon2.Version {
		return false, errors.New("unsupported argon2 version")
	}
	var m, t uint32
	var p uint8
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &m, &t, &p); err != nil {
		return false, err
	}
	salt, err := base64.RawStdEncoding.DecodeString(parts[4])
	if err != nil {
		return false, err
	}
	expectedHash, err := base64.RawStdEncoding.DecodeString(parts[5])
	if err != nil {
		return false, err
	}
	computed := argon2.IDKey([]byte(password), salt, t, m, p, uint32(len(expectedHash)))
	return subtle.ConstantTimeCompare(computed, expectedHash) == 1, nil
}
```

#### Python (`argon2-cffi`)

```python
from argon2 import PasswordHasher, Type
from argon2.exceptions import VerifyMismatchError

ph = PasswordHasher(
    time_cost=1,
    memory_cost=47104,  # 46 MiB (OWASP Option A)
    parallelism=1,
    hash_len=32,
    salt_len=16,
    type=Type.ID,
)

def hash_password(password: str) -> str:
    return ph.hash(password)

def verify_and_upgrade(password: str, stored_hash: str) -> tuple[bool, str | None]:
    try:
        ph.verify(stored_hash, password)
    except VerifyMismatchError:
        return False, None
    new_hash = ph.hash(password) if ph.check_needs_rehash(stored_hash) else None
    return True, new_hash
```

#### Rust (`argon2` crate)

```rust
use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Algorithm, Argon2, Params, Version,
};

fn build_argon2<'a>() -> Result<Argon2<'a>, argon2::Error> {
    // OWASP Option A: 47104 KiB (46 MiB), t = 1, p = 1, 32-byte tag
    let params = Params::new(47104, 1, 1, Some(32))?;
    Ok(Argon2::new(Algorithm::Argon2id, Version::V0x13, params))
}

pub fn hash_password(password: &str) -> Result<String, argon2::password_hash::Error> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = build_argon2().map_err(|_| argon2::password_hash::Error::Algorithm)?;
    Ok(argon2.hash_password(password.as_bytes(), &salt)?.to_string())
}

pub fn verify_password(password: &str, phc_hash: &str) -> bool {
    let Ok(parsed) = PasswordHash::new(phc_hash) else {
        return false;
    };
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .is_ok()
}
```

#### Node.js (`argon2` 或原生 `node:crypto` ≥ v24.7)

使用社区广泛采用的 `argon2`（原生 C 绑定）包：

```javascript
import argon2 from "argon2";

const ARGON2_OPTS = {
  type: argon2.argon2id,
  memoryCost: 47104, // 46 MiB (OWASP Option A)
  timeCost: 1,
  parallelism: 1,
  hashLength: 32,
};

export async function hashPassword(password) {
  return argon2.hash(password, ARGON2_OPTS);
}

export async function verifyPassword(password, storedHash) {
  const ok = await argon2.verify(storedHash, password);
  const needsRehash = ok && argon2.needsRehash(storedHash, ARGON2_OPTS);
  return { ok, needsRehash };
}
```

若使用较新版本 Node.js 内置的 `node:crypto`（无需第三方原生依赖），可通过 `crypto.argon2` 异步派生后按恒定时间比对 `crypto.timingSafeEqual` 校验（注意 `node:crypto` 直接返回原始派生字节，需自行封装与解析 PHC 字符串）。

## 5. FIPS 140 与 NIST SP 800-63B 实战合规边界

尽管 Argon2id 在密码学与安全工程社区已是公认的现代默认首选，但在受美国联邦政府、金融、医疗或国防合规约束的环境中，选型仍需严格对照 **NIST** 与 **CMVP** 的核准算法清单：

- **FIPS 140 与 NIST 核准清单差异**：虽然美国 [NIST SP 800-63B（2017 年 Rev. 3 第 5.1.1.2 节）](https://pages.nist.gov/800-63-3/sp800-63b.html)鼓励使用内存困难函数来抵御离线攻击，并列举 `PBKDF2`（`SP 800-132`）与 `Balloon` 作为合规示例；到了 [NIST SP 800-63B-4（2025 年第 3.1.1.2 节）](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/#passwordver)，条文更进一步直接指向 [NIST SP 800-132](https://csrc.nist.gov/pubs/sp/800/132/final)（或 NIST 更新的密码哈希指引）。然而 **Argon2** 目前仍不在 `SP 800-132` 或 CMVP [FIPS 140-3](https://csrc.nist.gov/pubs/fips/140-3/final) 核准算法清单（`SP 800-140C Rev. 2`）内。
- **OWASP 的 FIPS 合规替代方案**：若系统必须通过严格的 FIPS 140-2 / FIPS 140-3 验证环境，[OWASP Password Storage Cheat Sheet（PBKDF2 章节）](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2)明确建议改用 **`PBKDF2-HMAC-SHA256` 至少 600,000 次迭代**（或 `PBKDF2-HMAC-SHA512` `220,000` 次迭代），而不能直接选用 Argon2id。

简言之：一般互联网与企业应用应优先采用 **Argon2id**；唯有当系统受限于严格的 **FIPS 140-2 / FIPS 140-3** 密码模块合规边界时，才应切换至上述高迭代次数的 `PBKDF2-HMAC` 配置，并在合规允许后逐步评估迁移策略。

<p class="mfig-source-note"><strong>规范与官方资源汇总：</strong><a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Password Storage Cheat Sheet</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2" target="_blank" rel="noopener noreferrer">OWASP PBKDF2 FIPS Guidance</a> · <a href="https://www.rfc-editor.org/rfc/rfc9106" target="_blank" rel="noopener noreferrer">RFC 9106: Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications</a> · <a href="https://pages.nist.gov/800-63-4/sp800-63b/authenticators/#passwordver" target="_blank" rel="noopener noreferrer">NIST SP 800-63B-4 (Section 3.1.1.2)</a> · <a href="https://pages.nist.gov/800-63-3/sp800-63b.html" target="_blank" rel="noopener noreferrer">NIST SP 800-63B Rev. 3</a> · <a href="https://csrc.nist.gov/pubs/sp/800/132/final" target="_blank" rel="noopener noreferrer">NIST SP 800-132</a> · <a href="https://csrc.nist.gov/pubs/fips/140-3/final" target="_blank" rel="noopener noreferrer">FIPS 140-3</a> · <a href="https://github.com/P-H-C/phc-winner-argon2" target="_blank" rel="noopener noreferrer">P-H-C/phc-winner-argon2</a> · <a href="https://www.password-hashing.net/" target="_blank" rel="noopener noreferrer">Password Hashing Competition (PHC)</a></p>
