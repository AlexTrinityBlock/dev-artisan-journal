---
title: "CycloneDX VEX 完整解析：用机器可读的可利用性声明终结 SBOM 告警疲劳"
description: "深入解析 OWASP CycloneDX VEX（Vulnerability Exploitability eXchange）：为何仅有 SBOM 会导致告警疲劳、VEX 与 VDR 的区别、CycloneDX 1.6/1.7 的 6 种分析状态与 9 种理由代码、通过 BOM-Link（urn:cdx）解耦管理、完整 JSON 示例，以及与 OpenVEX、CSAF 的对比。"
pubDate: 2026-12-06T10:02:01+01:00
category: "Security"
tags: ["CycloneDX", "VEX", "SBOM", "Supply Chain Security", "Vulnerability Management", "OWASP", "DevSecOps"]
keywords: ["CycloneDX VEX", "OWASP CycloneDX 1.7", "SBOM", "BOM-Link urn:cdx", "OpenVEX", "CSAF", "软件供应链安全", "DevSecOps", "漏洞管理", "安全架构师"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "CycloneDX VEX 文章封面，包含 CycloneDX 官方标志与 OWASP SBOM 权威指南缩略图"
---

# CycloneDX VEX 完整解析：用机器可读的可利用性声明终结 SBOM 告警疲劳

软件物料清单（SBOM）解决了供应链透明度的问题，但它在工程落地中也迅速暴露出一个新的瓶颈：**告警疲劳（Alert Fatigue）**。当安全扫描器比对一份完整的 SBOM 与 CVE 数据库时，往往会为某个传递依赖报出数十甚至上百条高危漏洞，然而在具体产品的编译配置、运行时环境或调用路径下，其中绝大多数漏洞根本无法被触发。**OWASP CycloneDX VEX（Vulnerability Exploitability eXchange）** 正是为解决这一问题而生：它以机器可读的标准化方式，向安全团队、下游客户与自动化门禁明确声明“某项已知漏洞在当前产品上下文中是否真正可利用，以及背后的工程依据”。

<p class="mfig-source-note"><span class="mfig-source-label">官方一手资料</span> <a href="https://cyclonedx.org/capabilities/vex/">CycloneDX VEX Capability</a> · <a href="https://cyclonedx.org/capabilities/vdr/">CycloneDX VDR Capability</a> · <a href="https://cyclonedx.org/capabilities/bomlink/">CycloneDX BOM-Link Capability</a> · <a href="https://cyclonedx.org/docs/1.6/json/">CycloneDX 1.6 JSON Reference</a> · <a href="https://cyclonedx.org/capabilities/vdr/#vdr-vs-vex">VDR vs VEX Comparison</a> · <a href="https://www.cisa.gov/resources-tools/resources/minimum-requirements-vulnerability-exploitability-exchange-vex">Minimum Requirements for Vulnerability Exploitability eXchange (VEX)</a> · <a href="https://github.com/CycloneDX/bom-examples/tree/master/VEX">CycloneDX VEX Examples</a></p>

<figure class="fig">
  <img src="/images/cyclonedx-vex/fig01-object-type-overview.avif" alt="OWASP CycloneDX 顶层对象类型总览，涵盖 Metadata、Components、Services、Dependencies、Compositions、Vulnerabilities、Formulation、Annotations、Definitions、Declarations 与 Citations" width="1200" height="150" loading="eager" />
  <figcaption>OWASP CycloneDX 规范的 11 个顶层对象域概览：<code>Vulnerabilities</code> 作为一等公民对象直接内置于标准 Schema 中，支撑 VDR 与 VEX 能力。（来源：<a href="https://cyclonedx.org/guides/OWASP_CycloneDX-Authoritative-Guide-to-SBOM-en.pdf">OWASP CycloneDX Authoritative Guide to SBOM</a>）</figcaption>
</figure>

## 1. 为何仅有 SBOM 会导致告警疲劳

SBOM 本质上是一份**静态组件清单**，回答的是“软件里包含了哪些组件、版本号与依赖关系是什么”。然而，**组件存在并不等于漏洞可利用**。在现代云原生与嵌入式开发中，以下情形比比皆是：

- **死代码与未调用路径**：应用引入了大型工具库（如解析器或加密套件），但实际业务代码从未调用存在漏洞的函数或子模块。
- **构建时裁剪**：存在漏洞的代码分支在编译阶段已被条件编译宏、Tree-shaking 或链接器剔除，根本没有进入最终二进制产物。
- **配置与环境前置条件不满足**：漏洞仅在启用了特定不安全配置、特定操作系统内核特性或非默认插件时才可被触发。
- **缓解控制阻断**：虽然漏洞代码可达，但边界 WAF、沙箱权限隔离、编译器堆栈保护（如 CFI/ASLR）或上游反向移植补丁（Backport）已经阻断了利用链。

如果缺乏机器可读的可利用性声明，每次构建生成的 SBOM 都会触发大量误报。产品安全事件响应团队（PSIRT）不得不通过邮件、PDF 公告或工单反复向客户解释“为何这个 CVE 不影响我们”，而客户侧的扫描平台（如 Dependency-Track、Trivy、Grype 等）依然会在每次流水线中持续红灯告警。VEX 的核心价值，就是把这种人工解释转化为**可自动校验、可审计、可随构建产物分发的结构化事实**。

## 2. VEX 与 VDR 的区别：漏洞披露 vs. 可利用性交换

在 OWASP CycloneDX 生态中，**VDR（Vulnerability Disclosure Report，漏洞披露报告）** 与 **VEX（Vulnerability Exploitability eXchange，漏洞可利用性交换）** 共用同一套 `vulnerabilities[]` 数据模型，但它们解决的业务问题与适用场景截然不同：

| 对比维度 | VDR（漏洞披露报告） | VEX（漏洞可利用性交换） |
| :--- | :--- | :--- |
| **核心定位** | 面向特定产品的全面**已知与未知漏洞清单**（类似结构化安全公告） | 聚焦于特定已知漏洞的**可利用性状态断言** |
| **覆盖范围** | 第一方自研代码、第三方库、开源组件、历史漏洞与新披露缺陷 | 主要针对与 SBOM 组件关联的已知漏洞（如 CVE），用于澄清风险上下文 |
| **核心目的** | 向利益相关方完整披露“存在哪些漏洞、严重程度与修复方案” | 消除“SBOM 噪音”，明确指出哪些漏洞在当前上下文中**实际不受影响** |
| **对“未受影响”的表达** | 通常不以列举大量“不适用 CVE”为主，重点在于已确认受影响项 | 核心场景之一就是通过 `not_affected` 与理由代码证明误报 |
| **标准对齐** | 对齐 ISO/IEC 29147（漏洞披露）与 ISO/IEC 30111（漏洞处理） | 对齐 CISA《Minimum Requirements for VEX》四态模型 |

简而言之：**VDR 回答“这个产品有哪些漏洞以及如何修复”，而 VEX 回答“扫描器报出来的这个 CVE 在本产品中到底能不能被利用”**。两者并非互斥，而是相辅相成：在 CycloneDX 中，同一份 `vulnerabilities[]` 结构既可以承载完整的 VDR，也可以作为轻量级独立 VEX 文档分发。

<figure class="fig">
  <img src="/images/cyclonedx-vex/fig02-vulnerabilities-model.avif" alt="CycloneDX Vulnerabilities 数据模型结构图，包含 Details、Source、Exploitability (VEX)、Targets Affected、Proof of Concept、Advisories、Risk Ratings、Evidence、Version Ranges 与 Recommendations" width="1200" height="99" loading="lazy" />
  <figcaption>CycloneDX <code>vulnerabilities[]</code> 数据模型核心子域：将漏洞标识、评分（<code>ratings</code>）、受影响目标（<code>affects</code>）与可利用性分析（<code>analysis</code>）统一封装。（来源：<a href="https://cyclonedx.org/docs/1.6/json/">CycloneDX 1.6 JSON Reference</a>）</figcaption>
</figure>

## 3. CycloneDX 1.6/1.7 的 6 种分析状态、9 种理由代码与 5 种响应动作

CISA 在《Minimum Requirements for Vulnerability Exploitability eXchange (VEX)》中定义了格式中立的 4 种基础状态（`not_affected`、`affected`、`fixed`、`under_investigation`）。CycloneDX 1.6 及 1.7 在此基础上提供了更精细的工程语义，将 `vulnerabilities[].analysis.state` 细分为 **6 种分析状态**，并配套 **9 种理由代码（`justification`）** 与 **5 种响应动作（`response`）**。

<figure class="fig">
  <img src="/images/cyclonedx-vex/vex-state-justification-matrix.svg" alt="CISA VEX 四种基础状态到 CycloneDX 1.6 analysis.state 六种状态、九种理由代码与五种响应动作的映射矩阵" width="960" height="440" loading="lazy" />
  <figcaption>CISA VEX 最小要素到 CycloneDX 1.6 <code>analysis</code> 模型的语义映射：涵盖 6 种分析状态、<code>not_affected</code> 所需的 9 种理由代码，以及 <code>exploitable</code> 对应的 5 种响应动作。</figcaption>
</figure>

### 6 种 `analysis.state` 分析状态

1. **`not_affected`（不受影响）**：组件虽然存在于 SBOM 中，但经过工程验证确认该漏洞在当前产品上下文中不可利用。**按 CISA 与行业最佳实践，选择此状态时必须同时提供 `justification` 理由代码或 `detail` 说明**。
2. **`exploitable`（可利用）**：确认漏洞代码路径可达且会对产品造成真实安全影响，需尽快采取修复或缓解措施（对应 CISA 的 `affected`）。
3. **`in_triage`（排查评估中）**：安全团队或 PSIRT 正在对漏洞的可达性、环境前置条件与影响范围进行研判，尚未得出最终结论（对应 CISA 的 `under_investigation`）。
4. **`resolved`（已解决）**：漏洞已通过升级组件版本、移除依赖或代码重构等方式彻底修复（对应 CISA 的 `fixed`）。
5. **`resolved_with_pedigree`（已通过谱系补丁解决）**：组件版本号本身未升级（常见于 Linux 发行版或长期支持分支），但供应商已反向移植（Backport）安全补丁，并通过 `component.pedigree.commits[]` 或 `patches[]` 记录完整变更谱系。
6. **`false_positive`（误报）**：漏洞扫描器因版本字符串匹配错误、CPE 映射偏差或同名组件混淆而产生的错误告警，组件实际并未包含有缺陷的源码。

### `not_affected` 对应的 9 种 `justification` 理由代码

当 `analysis.state` 为 `not_affected` 时，CycloneDX 提供了 9 个标准化的机器可读理由枚举：

- **`code_not_present`**：存在漏洞的代码文件或函数未包含在最终构建产物中（例如源码已裁剪或仅存在于开发/测试依赖中）。
- **`code_not_reachable`**：漏洞代码虽然存在于产物中，但基于静态调用图或动态追踪确认程序控制流永远不会执行到该路径。
- **`requires_configuration`**：漏洞利用依赖特定的非默认或受限配置，而当前产品的默认或强制配置未启用该选项。
- **`requires_dependency`**：漏洞仅在同时安装了另一个未包含在本产品中的第三方依赖时才会被触发。
- **`requires_environment`**：漏洞需要特定的操作系统、硬件架构或运行时环境条件，而目标部署环境不具备该条件。
- **`protected_by_compiler`**：编译器安全机制（如栈保护、CFI、边界检查等）已从底层阻断了该漏洞的利用条件。
- **`protected_at_runtime`**：运行时防护机制（如容器 seccomp、AppArmor、JVM/Wasm 沙箱策略）阻断了利用行为。
- **`protected_at_perimeter`**：网络或应用边界防护（如 WAF 规则、API 网关过滤、防火墙策略）拦截了触发载荷。
- **`protected_by_mitigating_control`**：存在其他显式设计的架构级或业务级缓解控制，消除了实际可利用性。

### `exploitable` 对应的 5 种 `response` 响应动作

当确认状态为 `exploitable` 时，供应商可以通过 `analysis.response[]` 数组给出清晰的处置建议：

- **`can_not_fix`**：受限于上游停止维护、硬件约束或架构限制，当前无法提供修复补丁。
- **`will_not_fix`**：供应商评估后决定不进行修复（例如影响极低或即将停止生命周期）。
- **`update`**：建议用户升级到指定的新版本或安全补丁版本。
- **`rollback`**：建议回退到尚未引入该漏洞的先前稳定版本。
- **`workaround_available`**：尚无官方补丁，但提供了经过验证的临时规避或配置缓解方案（通常配合 `analysis.detail` 描述具体操作）。

## 4. 通过 BOM-Link（`urn:cdx`）解耦管理 SBOM 与 VEX

在实际 DevSecOps 流水线中，**SBOM 与 VEX 的生命周期天然不同步**：

- **SBOM 是构建时静态产物**：一旦软件版本发布并完成签名（例如 Cosign/Sigstore 签名或生成内容寻址哈希），SBOM 就应当保持**不可变（Immutable）**。
- **VEX 是持续演进的动态产物**：新的 CVE 每天都在披露，安全团队的研判状态也会从 `in_triage` 逐步流转到 `not_affected`、`exploitable` 或 `resolved`。

如果采用**嵌入式 VEX（Pattern A）**——即把 `vulnerabilities[]` 直接塞进原始 `sbom.json` 里——每当新漏洞出现或状态更新时，团队都必须重新生成并重新签名整个 SBOM，这会直接破坏发布件的不可变哈希与供应链溯源链条。

<figure class="fig">
  <img src="/images/cyclonedx-vex/vex-sbom-bomlink-flow.svg" alt="嵌入式 VEX 与基于 BOM-Link 解耦独立 VEX 的架构对比图，展示 urn:cdx URI 如何将不断演进的 vex.json 精确关联到已签名的不可变 sbom.json" width="960" height="380" loading="lazy" />
  <figcaption>架构模式对比：Pattern A（嵌入式 VEX）每次更新研判都会篡改 SBOM 摘要；Pattern B（独立 VEX + BOM-Link）通过 <code>urn:cdx:&lt;uuid&gt;/&lt;version&gt;#&lt;bom-ref&gt;</code> 实现跨文档精确引用，确保原始 SBOM 签名长期有效。</figcaption>
</figure>

**解耦式独立 VEX + BOM-Link（Pattern B）** 是生产环境的推荐架构。CycloneDX 的 **BOM-Link** 规范定义了标准的 `urn:cdx` URI 语法：

```text
urn:cdx:<serialNumber-uuid>/<version>#<bom-ref>
```

- `<serialNumber-uuid>`：目标 SBOM 根字段 `serialNumber` 中的 UUID（去掉 `urn:uuid:` 前缀）。
- `<version>`：目标 SBOM 的整数字段 `version`（例如 `1`）。
- `<bom-ref>`：目标 SBOM 中某个具体组件或服务的 `bom-ref` 标识符（例如 `pkg:npm/lodash@4.17.20`）。

借助 `affects[].ref` 中的 BOM-Link，独立的 `vex.json` 可以随研判进度自由迭代发布 `version: 1`、`version: 2`、`version: 3`……而构建时生成的 `sbom.json` 及其数字签名始终保持原封不动。

## 5. 完整 CycloneDX VEX JSON 示例与验证

下面是一份符合 **CycloneDX 1.6 JSON Schema** 的独立 VEX 文档示例，展示了如何通过 `urn:cdx` BOM-Link 关联外部已签名 SBOM，并同时声明两条典型漏洞研判结果（一条为带理由代码的 `not_affected`，另一条为带响应动作的 `exploitable`）：

```json
{
  "$schema": "http://cyclonedx.org/schema/bom-1.6.schema.json",
  "bomFormat": "CycloneDX",
  "specVersion": "1.6",
  "serialNumber": "urn:uuid:a4b9c2d1-7e3f-4a12-9b8c-1029384756ab",
  "version": 2,
  "metadata": {
    "timestamp": "2026-12-06T08:30:00Z",
    "tools": {
      "components": [
        {
          "type": "application",
          "name": "cyclonedx-vex-publisher",
          "version": "2.4.0"
        }
      ]
    },
    "authors": [
      {
        "name": "Example Corp PSIRT",
        "email": "psirt@example.com"
      }
    ]
  },
  "vulnerabilities": [
    {
      "id": "CVE-2021-23337",
      "source": {
        "name": "NVD",
        "url": "https://nvd.nist.gov/vuln/detail/CVE-2021-23337"
      },
      "analysis": {
        "state": "not_affected",
        "justification": "code_not_reachable",
        "detail": "Call-graph analysis confirms lodash.template() is never invoked anywhere in the payment-gateway service; only _.merge and _.cloneDeep are bundled.",
        "firstIssued": "2026-12-01T10:00:00Z",
        "lastUpdated": "2026-12-06T08:25:00Z"
      },
      "affects": [
        {
          "ref": "urn:cdx:3e671687-395b-41f5-a30f-a58921a69b79/1#pkg:npm/lodash@4.17.20"
        }
      ]
    },
    {
      "id": "CVE-2024-45337",
      "source": {
        "name": "NVD",
        "url": "https://nvd.nist.gov/vuln/detail/CVE-2024-45337"
      },
      "analysis": {
        "state": "exploitable",
        "response": [
          "update",
          "workaround_available"
        ],
        "detail": "SSH ServerCallback authorization check can be bypassed under specific key-reuse flows. Upgrade golang.org/x/crypto to v0.31.0 or restrict public-key callback caching immediately.",
        "firstIssued": "2026-12-05T14:00:00Z",
        "lastUpdated": "2026-12-06T08:28:00Z"
      },
      "affects": [
        {
          "ref": "urn:cdx:3e671687-395b-41f5-a30f-a58921a69b79/1#pkg:golang/golang.org/x/crypto@0.29.0"
        }
      ]
    }
  ]
}
```

在实际工程中，可以使用官方 CLI 工具在 CI/CD 阶段对生成结果进行 Schema 校验与格式转换：

```bash
# 使用 CycloneDX CLI 验证独立 VEX 文档是否符合 1.6 JSON Schema
cyclonedx validate --input-file vex.json --input-version v1_6 --input-format json
```

在消费端，**OWASP Dependency-Track**、**Trivy** 等主流安全平台均可直接导入上述 `vex.json`：系统会自动解析 `urn:cdx` BOM-Link，将 `CVE-2021-23337` 标记为已抑制的 `not_affected` 从而消除误报，同时把 `CVE-2024-45337` 推向高优先级修复队列。

## 6. 格式选型对比：CycloneDX VEX vs. OpenVEX vs. CSAF

目前业界实现 CISA VEX 最小要素的主流格式主要有三种：**CycloneDX VEX**、**OpenVEX** 与 **OASIS CSAF 2.0**。团队在技术选型时可根据自身工具链生态进行权衡：

| 对比维度 | CycloneDX VEX | OpenVEX | OASIS CSAF 2.0 (VEX Profile) |
| :--- | :--- | :--- | :--- |
| **主导机构** | OWASP Foundation (ECMA-424) | OpenSSF / Chainguard | OASIS Open |
| **设计哲学** | 全栈 BOM 生态原生集成，同一 Schema 覆盖 SBOM / VDR / VEX | 极简主义、专为 VEX 设计的轻量 JSON-LD 文档 | 企业级安全公告标准，VEX 为其内置 Profile 之一 |
| **与 SBOM 关联方式** | 原生 `bom-ref` 或跨文档 `urn:cdx` BOM-Link | 通过 PURL（Package URL）或文件哈希松耦合关联 | 通过 Product Tree（CPE、PURL、哈希）定义层级产品树 |
| **状态与理由粒度** | 6 种状态 + 9 种理由代码 + 5 种响应动作 | 4 种 CISA 基础状态 + 5 种理由代码 | 4 种 CISA 基础状态 + 5 种理由代码 |
| **典型适用场景** | 已采用 CycloneDX SBOM、Dependency-Track 或 AppSec 流水线的团队 | 容器镜像构建（如 Wolfi、Chainguard、Cosign attestation） | 大型软硬件供应商发布正式安全公告（PSIRT 门户与政企合规） |

如果研发体系已经以 CycloneDX 作为 SBOM 标准，直接采用 **CycloneDX VEX + BOM-Link** 可以避免跨格式映射带来的语义损耗，并复用同一套签名、验证与存储基础设施。

<p class="mfig-source-note"><span class="mfig-source-label">参考资料与延伸阅读</span> <a href="https://cyclonedx.org/capabilities/vex/">CycloneDX VEX Capability</a> · <a href="https://cyclonedx.org/capabilities/vdr/">CycloneDX VDR Capability</a> · <a href="https://cyclonedx.org/capabilities/bomlink/">CycloneDX BOM-Link Capability</a> · <a href="https://cyclonedx.org/docs/1.6/json/">CycloneDX 1.6 JSON Reference</a> · <a href="https://cyclonedx.org/capabilities/vdr/#vdr-vs-vex">VDR vs VEX Comparison</a> · <a href="https://www.cisa.gov/resources-tools/resources/minimum-requirements-vulnerability-exploitability-exchange-vex">Minimum Requirements for Vulnerability Exploitability eXchange (VEX)</a> · <a href="https://github.com/CycloneDX/bom-examples/tree/master/VEX">CycloneDX VEX Examples</a></p>
