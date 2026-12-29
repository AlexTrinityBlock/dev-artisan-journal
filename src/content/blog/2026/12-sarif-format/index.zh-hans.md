---
title: "SARIF v2.1.0 完整解析：静态分析结果的通用交换格式"
description: "深入解析 OASIS SARIF v2.1.0 Plus Errata 01 标准：核心对象模型、最小合法 JSON 示例、GitHub Code Scanning 官方限制与 security-severity 映射表、生态工具与七个常见踩坑点。"
pubDate: 2026-12-29T06:40:00+01:00
category: "Security"
tags: ["SARIF", "SAST", "OASIS", "AppSec", "GitHub Code Scanning", "JSON"]
keywords: ["SARIF", "SARIF v2.1.0", "静态分析结果交换格式", "Static Analysis Results Interchange Format", "OASIS 标准", "Errata 01", "SAST", "AppSec", "DevSecOps", "GitHub Code Scanning", "security-severity", "partialFingerprints", "sarifLog", "reportingDescriptor", "physicalLocation", "Opengrep", "Semgrep", "CodeQL", "Trivy", "Gitleaks", "VS Code SARIF Viewer", "Sarif.Multitool", "sarif-tools", "Azure DevOps AdvancedSecurity-Publish", "GitLab SAST", "JSON Schema"]
cardImage: "./cover.webp"
cardImageAlt: "SARIF v2.1.0 技术文章封面：呈现跨安全扫描工具与 CI/CD 平台的标准化静态分析结果交换格式"
readTime: "10 min read"
featured: false
author: "Alex.Hsiao"
---

# SARIF v2.1.0 完整解析：静态分析结果的通用交换格式

对同一个仓库运行五套静态分析工具（不实际运行程序，直接检查源代码来找出漏洞与安全风险的工具），通常会得到五种互不兼容的输出：一套把带 ANSI 色码（终端色彩控制码）的文本打印到 stdout（标准输出），另一套导出脆弱的 CSV（逗号分隔值），第三套吐出使用 0-based 偏移量的自定义 JSON（JavaScript 对象表示法），还有两套对“高严重度”的定义完全不同。要在这座巴别塔上建立 CI/CD（持续集成／持续交付）质量门禁或统一安全仪表板，应用安全工程很快就会退化成脆弱的胶水代码维护。

**SARIF（Static Analysis Results Interchange Format）v2.1.0** 正是从数据格式层解决这个问题。你可以把它想成一份**标准化的医院化验单**：无论医院使用 A 品牌还是 B 品牌的检测仪，每位医生看到的字段格式都完全一致，不必费力辨认八种不同的手写便条。它是由 **OASIS**（结构化信息标准促进组织）制定的 JSON 交换标准，让任何扫描器——无论是 SAST（静态应用程序安全测试）引擎、凭据检测器、容器扫描器还是 Linter——都能输出 **GitHub Code Scanning**、**Azure DevOps**、**GitLab SAST 工作流**与 **VS Code** 直接理解的报告，不必为每套工具编写专属解析器。如果你已经参考我们另一篇 [Opengrep SAST 实战指南](/zh-hans/blog/2026/12-opengrep-sast/)，`--sarif` 就是把本地 CLI（命令行界面）输出转为 Pull Request 可追踪告警的关键桥梁。

<p class="mfig-source-note"><strong>原始资料来源（Primary Sources）：</strong> <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF v2.1.0 Errata 01 JSON Schema</a> · <a href="https://github.com/oasis-tcs/sarif-spec" target="_blank" rel="noopener noreferrer">oasis-tcs/sarif-spec</a> · <a href="https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support" target="_blank" rel="noopener noreferrer">SARIF support for code scanning (GitHub Docs)</a> · <a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a>。</p>

<figure class="mfig"><div style="background:#ffffff;border:1px solid #d4d7dc;border-radius:6px;padding:18px 28px;display:flex;align-items:center;justify-content:center;gap:20px;flex-wrap:wrap;"><img src="/images/sarif-format/official-oasis-logo.avif" alt="OASIS 官方标志：SARIF v2.1.0 标准制定组织" width="240" height="66" loading="lazy" /></div><figcaption><strong>OASIS 官方标准身份。</strong> SARIF v2.1.0 由 OASIS SARIF 技术委员会负责维护（主席 David Keaton、Luke Cartey；编辑 Michael C. Fanning、Laurence J. Golding）。来源：<a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">OASIS SARIF v2.1.0 Plus Errata 01</a>。</figcaption></figure>

> **核心速览（OASIS SARIF v2.1.0 规范）：**
> - **官方标准名称：** **Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01** —— 可以把它想成**国家级官方建筑规范，加上后续补齐勘误与澄清说明的修订页**，让所有人对齐最新规则而不必整本重写。
> - **发布时间：** OASIS 标准于 **2020 年 3 月 27 日**发布 · Errata 01 于 **2023 年 8 月 28 日**批准
> - **技术委员会：** OASIS SARIF TC（技术委员会） — 主席：**David Keaton**、**Luke Cartey** · 编辑：**Michael C. Fanning**、**Laurence J. Golding**
> - **传输格式：** **UTF-8**（标准 Unicode 文本编码）**JSON**，可通过官方 [`sarif-schema-2.1.0.json`](https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json) 校验（同时镜像于 [SchemaStore](https://json.schemastore.org/sarif-2.1.0.json)）。这份 JSON Schema（`$schema`）就像一张**填空式核对表／蓝图**，让机器在上传前就能先帮你抓出拼写错误或漏填字段。
> - **默认扩展名：** `.sarif`（或 `.sarif.json`）

---

## 1. 为什么团队需要 SARIF（格式对比）

纯文本输出很适合工程师在终端里阅读，却极不适合自动化。在引入 SARIF 之前，团队通常通过三种权宜方式传递扫描结果，但只要加上第二套扫描器、跨行污点追踪（taint trace，追踪未受信任数据从输入到危险函数的流向）或跨 commit 的告警去重，这些做法就会迅速崩溃。

| 对比维度 | 纯文本 / `stdout` | CSV 导出 | 各工具自定义 JSON | **SARIF v2.1.0** |
| :--- | :--- | :--- | :--- | :--- |
| **Schema 标准化** | 无（自由格式） | 列字段随工具而异 | 各厂商私有定义 | **OASIS 标准** + JSON Schema |
| **精确代码位置** | 靠正则表达式提取行号 | 扁平行列字段 | 不一致（0- 或 1-based） | **1-based** `region` + URI（统一资源标识符）+ 片段 |
| **数据流 / 污点追踪** | 几乎无法表达 | 无法表达层级关系 | 工具专属嵌套结构 | 原生 `codeFlows` / `threadFlows` |
| **告警去重机制** | 行号偏移即失效 | 脆弱的字符串哈希 | 少有统一标准 | `partialFingerprints` 与 `fingerprints` |
| **规则元数据分离** | 每行重复输出 | 每行重复复制 | 常混在结果对象中 | 归一化集中于 `tool.driver.rules[]` |
| **CI/CD 与 IDE（集成开发环境）生态** | 仅限终端查看 | 电子表格 | 每套工具都需定制适配器 | **GitHub、Azure DevOps、GitLab、VS Code** |

SARIF 最核心的设计思想是**归一化（normalization）**——将 `rules[]` 与 `results[]` 分离。想象**在报告最前面先印好一次“交通法规手册”，之后每一张超速罚单只需要标注“违反第 42 条”**，而不必每次开单都把整条法规重新抄一遍。在 SARIF 里，规则说明、帮助链接与严重度标签只在 `run.tool.driver.rules[]` 定义一次，`run.results[]` 中的每条发现只需通过 `ruleId` 与 `ruleIndex` 引用回去。即使单条规则在大型 monorepo 中触发数百次，文件体积依然精简可控。

当安全漏洞涉及数据跨越多个文件或函数传递时，SARIF 原生的 `codeFlows[]` 与 `threadFlows[]` 还能画出完整的**面包屑追踪路径——就像从沾泥的鞋子踏进玄关一路走到客厅地毯的整串脚印**，而不只是最后那个引爆问题的脚印。

---

## 2. 核心对象模型与结构解析

每份合法的 SARIF 2.1.0 文档都是以单个 `sarifLog` 对象为根节点的树状结构。掌握下面六个核心对象，就足以阅读、生成或调试大多数生产环境中的 SARIF 文件。

<figure class="mfig"><img src="/images/sarif-format/fig01-sarif-object-model.svg" alt="SARIF v2.1.0 核心对象层级图：从 sarifLog 经过 run、tool.driver、reportingDescriptor 规则定义到 result 与 1-based physicalLocation" width="960" height="460" loading="lazy" /><figcaption><strong>SARIF v2.1.0 核心对象模型。</strong> 单个 <code>sarifLog</code> 包裹一个或多个 <code>run</code> 对象，将工具元数据与规则定义（<code>reportingDescriptor</code>）同具体发现（<code>result</code>）及 1-based 源码位置（<code>physicalLocation</code>）分离。</figcaption></figure>

| 对象 / 路径 | 是否必填 | 用途与关键属性 |
| :--- | :--- | :--- |
| **`sarifLog`**（根对象） | 是 | 顶层信封，声明 `version`（`"2.1.0"`）、可选的 `$schema` 以及 `runs` 数组。 |
| **`run`**（`runs[]`） | 是 | 代表某套分析工具的一次执行；包含 `tool`、`results[]` 及可选的 `invocations[]` / `artifacts[]`。 |
| **`run.tool.driver`** | 是 | 标识主要分析器（`name`、`informationUri`、`version` / `semanticVersion`）及其 `rules[]` 目录。 |
| **`reportingDescriptor`**（`rules[]`） | 推荐 | 单次定义每条规则：`id`、`name`、`shortDescription`、`fullDescription`、`helpUri`、`defaultConfiguration` 与 `properties`（如 `security-severity`、`tags`）。 |
| **`result`**（`results[]`） | 是 | 执行期间报告的一条发现：`ruleId`、`level`（`error`、`warning`、`note`、`none`）、`message.text`、`locations[]` 与 `partialFingerprints`。 |
| **`locations[].physicalLocation`** | 推荐 | 使用 `artifactLocation.uri`（正斜杠）与 **1-based** `region`（`startLine`、`startColumn`、`endLine`、`endColumn`、可选 `snippet`）精准标记代码位置。 |

> **重要索引规则：** 在 SARIF v2.1.0 中，`region.startLine`、`startColumn`、`endLine` 与 `endColumn` 全部都是从 **1 开始（1-based）**的正整数（`minimum: 1`）。数法就跟**一般大楼的楼层一样（1 楼、2 楼），而不是程序员写数组时习惯的 0 楼**。如果你的自定义脚本封装了输出 0-based 行号或列号的编译器 / AST（抽象语法树）解析器，在写出 SARIF 之前必须加 `1`。

---

## 3. 最小合法 SARIF 2.1.0 JSON 示例

下面是一份最小且符合 JSON Schema 规范的 SARIF 2.1.0 内容，模拟 **[Opengrep](/zh-hans/blog/2026/12-opengrep-sast/)** 报告一条严重的动态代码执行风险（`python.lang.security.audit.exec-detected`）。注意四个实战细节：规则元数据集中在 `driver.rules[]`（法规手册，并以 **CWE**——Common Weakness Enumeration，常见弱点枚举编号——标记弱点分类）、`security-severity` 以**字符串**表示（`"9.1"`）、`partialFingerprints` 就像贴在每个缺陷身上的**永久身份证贴纸**（就算你在它上方多加 10 行空行，仪表板依然认得这是同一个旧问题，不会误判成“全新”告警而刷屏），且 `region` 采用 **1-based** 坐标。

```json
{
  "$schema": "https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json",
  "version": "2.1.0",
  "runs": [
    {
      "tool": {
        "driver": {
          "name": "Opengrep",
          "informationUri": "https://opengrep.dev/",
          "rules": [
            {
              "id": "python.lang.security.audit.exec-detected",
              "name": "ExecDetected",
              "shortDescription": {
                "text": "Detected the use of exec() with potentially untrusted input."
              },
              "defaultConfiguration": {
                "level": "error"
              },
              "properties": {
                "tags": ["security", "external/cwe/cwe-095"],
                "security-severity": "9.1"
              }
            }
          ]
        }
      },
      "results": [
        {
          "ruleId": "python.lang.security.audit.exec-detected",
          "level": "error",
          "message": {
            "text": "Avoid passing dynamic input to exec(); use a safe allowlist or structured parser."
          },
          "locations": [
            {
              "physicalLocation": {
                "artifactLocation": {
                  "uri": "src/app/runner.py"
                },
                "region": {
                  "startLine": 42,
                  "startColumn": 5,
                  "endLine": 42,
                  "endColumn": 24,
                  "snippet": {
                    "text": "exec(user_expr)"
                  }
                }
              }
            }
          ],
          "partialFingerprints": {
            "primaryLocationLineHash": "9f86d081884c7d659a2feaa0c55ad015"
          }
        }
      ]
    }
  ]
}
```

如果想在推送分支前在本地查看或分类这份报告，可以直接使用官方 **VS Code SARIF Viewer** 扩展（`MS-SarifVSCode.sarif-viewer`），从结果面板一键跳转到编辑器的第 42 行。

<figure class="mfig"><img src="/images/sarif-format/official-vscode-sarif-hero.avif" alt="VS Code SARIF Viewer 官方截图，展示分组后的静态分析结果并直接链接到源代码行号" width="1200" height="710" loading="lazy" /><figcaption><strong>在 VS Code 进行本地查看与分类。</strong> 官方 <a href="https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer" target="_blank" rel="noopener noreferrer">SARIF Viewer</a> 扩展直接在 Visual Studio Code 内呈现规则说明、严重度等级、位置与调用流程。来源：<a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a>。</figcaption></figure>

---

## 4. SARIF 生态工具流水线

正因 SARIF 将**生产端（扫描器）**与**消费端（平台、查看器、校验工具）**解耦——就像统一规格的墙面插座，换插任何电器都不必重拉家里的电线——团队可以自由替换或叠加安全扫描器，而不必重写下游的 CI/CD 集成流程。

<figure class="mfig"><img src="/images/sarif-format/fig02-sarif-ecosystem-pipeline.svg" alt="SARIF 生态工具流水线图：从 Opengrep、CodeQL、Trivy、Gitleaks 等生产端经由 Schema 校验工具进入 GitHub Code Scanning、GitLab、Azure DevOps 与 VS Code" width="960" height="400" loading="lazy" /><figcaption><strong>端到端 SARIF 流水线。</strong> 各类扫描器生成标准化的 <code>.sarif</code> 产物，经过校验工具与 SDK 检查后，统一导入代码托管平台的安全页签与开发者 IDE。</figcaption></figure>

| 阶段 | 代表性工具 | 在工作流中的角色 |
| :--- | :--- | :--- |
| **生产端（扫描器）** | **[Opengrep](/zh-hans/blog/2026/12-opengrep-sast/)**（`--sarif`）、**Semgrep**、**CodeQL**、**Trivy**、**Gitleaks**、**Bandit**、**Checkov**、**ESLint** | 执行 SAST、SCA（软件成分分析，依赖组件扫描）、容器、IaC（基础设施即代码）或凭据扫描并输出 `.sarif` 文件。 |
| **校验器与 SDK（软件开发工具包）** | **[`microsoft/sarif-sdk`](https://github.com/microsoft/sarif-sdk)**（`Sarif.Multitool`）、**[`microsoft/sarif-tools`](https://github.com/microsoft/sarif-tools)** | 依据 OASIS Schema 校验、合并多次执行结果、转换 SARIF v1/v2，或生成 HTML/CSV 摘要。 |
| **CI/CD 消费端** | **[GitHub Code Scanning](https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support)**（[`github/codeql-action`](https://github.com/github/codeql-action)）、**[GitLab SAST 工作流](https://docs.gitlab.com/user/application_security/sast/)**、**[Azure DevOps `AdvancedSecurity-Publish@1`](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/advanced-security-publish-v1?view=azure-pipelines)** | 在 CI 期间导入 SARIF、执行告警去重、在 Pull Request 标注问题并执行合并门禁策略。 |
| **查看器（IDE）** | **[VS Code SARIF Viewer](https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer)**（`MS-SarifVSCode.sarif-viewer`） | 在编辑器内交互式查看规则、严重度与多步骤 `codeFlows`。 |

在 GitHub Actions 中，上传生成的 `.sarif` 文件可使用 [`github/codeql-action`](https://github.com/github/codeql-action) 内的 `upload-sarif` Action：

```yaml
- name: Upload SARIF results to GitHub Code Scanning
  uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: results.sarif
```

---

## 5. GitHub Code Scanning 官方限制与 `security-severity`

GitHub Code Scanning 是目前最常见的 SARIF v2.1.0 消费端，并对文件导入设定了**明确的上限**以及 `security-severity` 的**数值字符串映射标准**。你可以把上传上限想象成**一个“真空压缩后再过秤”的快递纸箱**：GitHub 计算的是 gzip 压缩后的体积，而不是未压缩的纯文本大小；而且**如果你一口气塞进 25,000 张问题单，前台只会保留最紧急的前 5,000 张**。超过硬性上限会导致上传被拒，或使低严重度的发现被截断。

<figure class="mfig"><img src="/images/sarif-format/fig03-github-limits-severity.svg" alt="GitHub Code Scanning SARIF 导入上限与 security-severity 字符串映射图（从 None 0.0 到 Critical 大于 9.0）" width="960" height="400" loading="lazy" /><figcaption><strong>GitHub Code Scanning 导入护栏。</strong> 数量上限保障平台处理预算，而 <code>properties["security-severity"]</code> 则将类似 CVSS（通用漏洞评分系统）的字符串分数映射为 Critical、High、Medium、Low 与 None 标签。</figcaption></figure>

### 官方导入上限一览

| SARIF 限制项 | 官方上限 | 超限时行为 |
| :--- | :--- | :--- |
| **Gzip 压缩后上传大小** | **10 MB** | 拒绝上传（系统检查 gzip 压缩后体积） |
| **单个文件 `runs` 数量** | **20** | 拒绝上传／多余 run 不予处理 |
| **单个 run 的 `results` 数量** | **25,000** | 按严重度截断保留前 **5,000** 条 |
| **单个 run 的 `rules` 数量** | **25,000** | 超过上限导致拒绝 |
| **单个 run 的工具扩展（tool extensions）** | **100** | 超过上限导致拒绝 |
| **单个 result 的 Thread Flow Locations** | **10,000** | 截断保留 **1,000** 条 |
| **单个 result 的 Locations** | **1,000** | 截断保留 **100** 条 |
| **单个 rule 的 Tags** | **20** | 截断保留 **10** 个 |
| **单个仓库告警上限（Alert limit）** | **1,000,000** | 仓库告警总数上限 |

### `security-severity` 字符串映射表

当规则代表安全漏洞时，GitHub 会读取 `rule.properties["security-severity"]`（表示小数分数的**字符串**），用于显示安全严重度标签和筛选告警。如果 SARIF 的 `level`（`error`、`warning`、`note`）像是写着**“注意”的一般警示牌**，那么 `security-severity` 就是**类似地震震级的危险指数表，从 `"0.1"` 一路量到 `"10.0"`**（`"0.0"` 代表无风险）：

| 严重度标签 | `security-severity` 范围（字符串） | 示例值 |
| :--- | :--- | :--- |
| **Critical（严重）** | **`> 9.0`** | `"9.1"`、`"9.8"` |
| **High（高）** | **`7.0–8.9`** | `"7.5"`、`"8.8"` |
| **Medium（中）** | **`4.0–6.9`** | `"5.3"`、`"6.4"` |
| **Low（低）** | **`0.1–3.9`** | `"2.1"`、`"3.7"` |
| **None（无）** | **`0.0`** | `"0.0"` |

*（参考文档：[SARIF support for code scanning — GitHub Docs](https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support) 与 [Uploading a SARIF file to GitHub](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/integrate-with-existing-tools/upload-sarif-file)。）*

---

## 6. 七个常见踩坑与误解

大多数失败的 SARIF 上传都源于少数反复出现的错误。在上线自定义转换器或 CI 流水线之前，先核对这七点可以省下数小时的调试时间：

1. **0-based 与 1-based 行号／列号混淆：** SARIF 的 `region` 字段（`startLine`、`startColumn`、`endLine`、`endColumn`）严格采用 **1-based**——像一般大楼楼层（1 楼、2 楼），不是数组从 0 开始数。直接填入 0-based 的 AST 偏移量会让编辑器高亮错位一行，甚至在行号为 `0` 时直接校验失败。
2. **缺少 `partialFingerprints` 导致告警频繁重开：** 把 `partialFingerprints` 想成每个缺陷的**永久身份证贴纸**。若没有这个字段，只要在问题函数上方多加 10 行空行，GitHub Code Scanning 就可能关闭旧告警并新建一条“新”告警，丢失原有分类历史。
3. **在 `artifactLocation.uri` 使用 Windows 反斜杠：** URI 必须使用相对于仓库根目录的**正斜杠**（`/`），例如 `src/app/runner.py`，绝不可写成 `src\app\runner.py`。反斜杠会导致平台无法将告警正确关联到 Pull Request diff。
4. **把原始文件大小误认为 10 MB gzip 上限：** GitHub 的 **10 MB** 上传上限就像**真空压缩后再过秤的快递纸箱**——它计算的是 **gzip 压缩后**的大小，而不是未压缩的 JSON。一份重复结构较多的 45 MB JSON 压缩后往往小于 10 MB，但仍需留意单个 run 25,000 条结果的上限（超过后系统只保留最紧急的前 5,000 条）。
5. **`security-severity` 传入数字而非字符串：** GitHub 预期的是 `"security-severity": "9.1"`，而**不是** `"security-severity": 9.1`。传入未加引号的浮点数可能导致消费端直接忽略该安全分数。
6. **留下空的必填字符串：** 例如 `message.text`、`ruleId` 或 `tool.driver.name` 都必须是非空字符串。填入 `""` 作为占位符会无法通过严格的 Schema 校验或导入检查。
7. **混淆 `level` 与 `security-severity`：** 在 SARIF 中，`level`（`error`、`warning`、`note`、`none`）就像是写着**“注意”的一般警示牌**（通用诊断级别，类似编译器错误或提示），而 `properties["security-severity"]` 才是**地震震级／危险指数表**（`0.0`–`10.0`）。除非明确将 `security-severity` 设为大于 `9.0`，否则即使规则输出 `level: "error"` 也不会被标记为 Critical。

---

## 7. 上线前快速校验清单

将新扫描器集成进 CI/CD 之前，建议先对示例 `.sarif` 文件执行一次快速检查：

- 确认 `"version": "2.1.0"` 且文件采用合法 UTF-8 编码。
- 使用 [`sarif-schema-2.1.0.json`](https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json) 校验结构，或运行 [`microsoft/sarif-sdk`](https://github.com/microsoft/sarif-sdk) 提供的 `Sarif.Multitool`。
- 确认每条 `result.ruleId` 都能匹配 `run.tool.driver.rules[]` 中的条目（若预期产生安全告警，请确保 `security-severity` 为字符串格式）。
- 检查 `artifactLocation.uri` 是否使用正斜杠，以及 `region` 坐标是否均为 1-based。
- 检查 gzip 压缩后大小（`gzip -c results.sarif | wc -c`）与各项计数是否符合 GitHub 上限（gzip 后 10 MB、20 runs、每个 run 25,000 条结果／规则）。

<p class="mfig-source-note"><strong>完整原始资料来源（Complete Primary Sources）：</strong><br /><a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01 (Complete)</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Errata 01</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 OASIS Standard (27 March 2020)</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF v2.1.0 Errata 01 JSON Schema (OASIS)</a> · <a href="https://json.schemastore.org/sarif-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF 2.1.0 JSON Schema (SchemaStore)</a> · <a href="https://github.com/oasis-tcs/sarif-spec" target="_blank" rel="noopener noreferrer">oasis-tcs/sarif-spec</a> · <a href="https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support" target="_blank" rel="noopener noreferrer">SARIF support for code scanning (GitHub Docs)</a> · <a href="https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/integrate-with-existing-tools/upload-sarif-file" target="_blank" rel="noopener noreferrer">Uploading a SARIF file to GitHub (GitHub Docs)</a> · <a href="https://github.com/github/codeql-action" target="_blank" rel="noopener noreferrer">github/codeql-action</a> · <a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a> · <a href="https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer" target="_blank" rel="noopener noreferrer">SARIF Viewer — Visual Studio Marketplace</a> · <a href="https://github.com/microsoft/sarif-sdk" target="_blank" rel="noopener noreferrer">microsoft/sarif-sdk</a> · <a href="https://github.com/microsoft/sarif-tools" target="_blank" rel="noopener noreferrer">microsoft/sarif-tools</a> · <a href="https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/advanced-security-publish-v1?view=azure-pipelines" target="_blank" rel="noopener noreferrer">AdvancedSecurity-Publish@1 (Azure DevOps)</a> · <a href="https://docs.gitlab.com/user/application_security/sast/" target="_blank" rel="noopener noreferrer">Static Application Security Testing (SAST) — GitLab Docs</a>.</p>
