---
title: "SARIF v2.1.0 完整解析：靜態分析結果的通用交換格式"
description: "深入解析 OASIS SARIF v2.1.0 Plus Errata 01 標準：核心物件模型、最小合法 JSON 範例、GitHub Code Scanning 官方限制與 security-severity 對應表、生態系工具與七個常見踩坑點。"
pubDate: 2026-12-29T06:40:00+01:00
category: "Security"
tags: ["SARIF", "SAST", "OASIS", "AppSec", "GitHub Code Scanning", "JSON"]
keywords: ["SARIF", "SARIF v2.1.0", "靜態分析結果交換格式", "Static Analysis Results Interchange Format", "OASIS 標準", "Errata 01", "SAST", "AppSec", "DevSecOps", "GitHub Code Scanning", "security-severity", "partialFingerprints", "sarifLog", "reportingDescriptor", "physicalLocation", "Opengrep", "Semgrep", "CodeQL", "Trivy", "Gitleaks", "VS Code SARIF Viewer", "Sarif.Multitool", "sarif-tools", "Azure DevOps AdvancedSecurity-Publish", "GitLab SAST", "JSON Schema"]
cardImage: "./cover.webp"
cardImageAlt: "SARIF v2.1.0 技術文章封面：呈現跨安全掃描工具與 CI/CD 平台的標準化靜態分析結果交換格式"
readTime: "10 min read"
featured: false
author: "Alex.Hsiao"
---

# SARIF v2.1.0 完整解析：靜態分析結果的通用交換格式

對同一個儲存庫執行五套靜態分析工具（不實際執行程式，直接檢查原始碼來揪出臭蟲與安全風險的工具），通常會得到五種彼此不相容的輸出：一套把帶 ANSI 色碼（終端機色彩控制碼）的文字印到 stdout（標準輸出），另一套匯出脆弱的 CSV（逗號分隔值），第三套吐出使用 0-based 偏移量的自訂 JSON（JavaScript 物件表示法），還有兩套對「高嚴重度」的定義完全不同。要在這座巴別塔上建立 CI/CD（持續整合／持續交付）品質閘門或統一資安儀表板，應用安全工程很快就會退化成脆弱的膠水程式碼維護。

**SARIF（Static Analysis Results Interchange Format）v2.1.0** 正是從資料格式層解決這個問題。你可以把它想成一份**標準化的醫院驗血報告單**：無論醫院使用 A 廠牌還是 B 廠牌的儀器，每位醫師看到的欄位格式都完全一致，不必費力辨識八種不同的手寫便條。它是由 **OASIS**（結構化資訊標準促進組織）制定的 JSON 交換標準，讓任何掃描器——無論是 SAST（靜態應用程式安全測試）引擎、機密偵測器、容器掃描器或 Linter——都能輸出 **GitHub Code Scanning**、**Azure DevOps**、**GitLab SAST 工作流程**與 **VS Code** 直接看得懂的報告，不必為每套工具撰寫專屬解析器。如果你已經參考我們另一篇 [Opengrep SAST 實戰指南](/zh-hant/blog/2026/12-opengrep-sast/)，`--sarif` 就是把本機 CLI（命令列介面）輸出轉成 Pull Request 可追蹤警告的關鍵橋樑。

<p class="mfig-source-note"><strong>原始資料來源（Primary Sources）：</strong> <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF v2.1.0 Errata 01 JSON Schema</a> · <a href="https://github.com/oasis-tcs/sarif-spec" target="_blank" rel="noopener noreferrer">oasis-tcs/sarif-spec</a> · <a href="https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support" target="_blank" rel="noopener noreferrer">SARIF support for code scanning (GitHub Docs)</a> · <a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a>。</p>

<figure class="mfig"><div style="background:#ffffff;border:1px solid #d4d7dc;border-radius:6px;padding:18px 28px;display:flex;align-items:center;justify-content:center;gap:20px;flex-wrap:wrap;"><img src="/images/sarif-format/official-oasis-logo.avif" alt="OASIS 官方標誌：SARIF v2.1.0 標準制定組織" width="240" height="66" loading="lazy" /></div><figcaption><strong>OASIS 官方標準身分。</strong> SARIF v2.1.0 由 OASIS SARIF 技術委員會負責維護（主席 David Keaton、Luke Cartey；編輯 Michael C. Fanning、Laurence J. Golding）。來源：<a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">OASIS SARIF v2.1.0 Plus Errata 01</a>。</figcaption></figure>

> **重點速覽（OASIS SARIF v2.1.0 規格）：**
> - **官方標準名稱：** **Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01** —— 可以把它想成**國家級官方建築法規，加上後續補齊勘誤與釐清說明的修訂頁**，讓所有人對齊最新規則而不必整本重寫。
> - **發布時程：** OASIS 標準於 **2020 年 3 月 27 日**發布 · Errata 01 於 **2023 年 8 月 28 日**核准
> - **技術委員會：** OASIS SARIF TC（技術委員會） — 主席：**David Keaton**、**Luke Cartey** · 編輯：**Michael C. Fanning**、**Laurence J. Golding**
> - **傳輸格式：** **UTF-8**（標準 Unicode 文字編碼）**JSON**，可透過官方 [`sarif-schema-2.1.0.json`](https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json) 驗證（亦鏡像於 [SchemaStore](https://json.schemastore.org/sarif-2.1.0.json)）。這份 JSON Schema（`$schema`）就像一張**填空式檢核表／藍圖**，讓機器在上傳前就能先幫你抓出拼字錯誤或漏填欄位。
> - **預設副檔名：** `.sarif`（或 `.sarif.json`）

---

## 1. 為什麼團隊需要 SARIF（格式比較）

純文字輸出很適合工程師在終端機裡閱讀，卻極不適合自動化。在導入 SARIF 之前，團隊通常透過三種權宜方式傳遞掃描結果，但只要加上第二套掃描器、跨行污點追蹤（taint trace，追蹤未受信任資料從輸入到危險函式的流向）或跨 commit 的警告去重，這些做法就會迅速崩解。

| 比較維度 | 純文字 / `stdout` | CSV 匯出 | 各工具自訂 JSON | **SARIF v2.1.0** |
| :--- | :--- | :--- | :--- | :--- |
| **Schema 標準化** | 無（自由格式） | 欄位隨工具而異 | 各供應商私有定義 | **OASIS 標準** + JSON Schema |
| **精確程式碼位置** | 靠正規表示式擷取行號 | 扁平行列欄位 | 不一致（0- 或 1-based） | **1-based** `region` + URI（統一資源識別碼）+ 片段 |
| **資料流 / 污點追蹤** | 幾乎無法表達 | 無法表達階層關係 | 工具專屬巢狀結構 | 原生 `codeFlows` / `threadFlows` |
| **警告去重機制** | 行號偏移即失效 | 脆弱的字串雜湊 | 少有統一標準 | `partialFingerprints` 與 `fingerprints` |
| **規則中繼資料分離** | 每行重複輸出 | 每列重複複製 | 常混在結果物件中 | 正規化集中於 `tool.driver.rules[]` |
| **CI/CD 與 IDE（整合開發環境）生態** | 僅供終端機檢視 | 試算表 | 每套工具皆需客製轉接器 | **GitHub、Azure DevOps、GitLab、VS Code** |

SARIF 最核心的設計精神是**正規化（normalization）**——將 `rules[]` 與 `results[]` 分離。想像**在報告最前面先印好一次「交通法規手冊」，之後每一張超速罰單只需要標註「違反第 42 條」**，而不必每次開單都把整條法規重新抄一遍。在 SARIF 裡，規則說明、幫助連結與嚴重度標籤只在 `run.tool.driver.rules[]` 定義一次，`run.results[]` 中的每筆發現只需透過 `ruleId` 與 `ruleIndex` 參照回去。即使單一規則在大型 monorepo 中觸發數百次，檔案體積依然精簡可控。

當安全漏洞涉及資料跨越多個檔案或函式傳遞時，SARIF 原生的 `codeFlows[]` 與 `threadFlows[]` 還能畫出完整的**麵包屑追蹤路徑——就像從沾泥的鞋子踏進玄關一路走到客廳地毯的整串腳印**，而不只是最後那個引爆問題的腳印。

---

## 2. 核心物件模型與結構解析

每份合法的 SARIF 2.1.0 文件都是以單一 `sarifLog` 物件為根節點的樹狀結構。掌握下列六個核心物件，就足以閱讀、產生或除錯大多數生產環境中的 SARIF 檔案。

<figure class="mfig"><img src="/images/sarif-format/fig01-sarif-object-model.svg" alt="SARIF v2.1.0 核心物件階層圖：從 sarifLog 經過 run、tool.driver、reportingDescriptor 規則定義到 result 與 1-based physicalLocation" width="960" height="460" loading="lazy" /><figcaption><strong>SARIF v2.1.0 核心物件模型。</strong> 單一 <code>sarifLog</code> 包裝一或多個 <code>run</code> 物件，將工具中繼資料與規則定義（<code>reportingDescriptor</code>）與個別發現（<code>result</code>）及 1-based 原始碼位置（<code>physicalLocation</code>）分離。</figcaption></figure>

| 物件 / 路徑 | 是否必填 | 用途與關鍵屬性 |
| :--- | :--- | :--- |
| **`sarifLog`**（根物件） | 是 | 頂層信封，宣告 `version`（`"2.1.0"`）、選填的 `$schema` 以及 `runs` 陣列。 |
| **`run`**（`runs[]`） | 是 | 代表某一套分析工具的一次執行；包含 `tool`、`results[]` 與選填的 `invocations[]` / `artifacts[]`。 |
| **`run.tool.driver`** | 是 | 識別主要分析器（`name`、`informationUri`、`version` / `semanticVersion`）與其 `rules[]` 目錄。 |
| **`reportingDescriptor`**（`rules[]`） | 建議 | 單次定義每條規則：`id`、`name`、`shortDescription`、`fullDescription`、`helpUri`、`defaultConfiguration` 與 `properties`（如 `security-severity`、`tags`）。 |
| **`result`**（`results[]`） | 是 | 執行期間回報的一筆發現：`ruleId`、`level`（`error`、`warning`、`note`、`none`）、`message.text`、`locations[]` 與 `partialFingerprints`。 |
| **`locations[].physicalLocation`** | 建議 | 使用 `artifactLocation.uri`（正斜線）與 **1-based** `region`（`startLine`、`startColumn`、`endLine`、`endColumn`、選填 `snippet`）精準標記程式碼位置。 |

> **重要索引規則：** 在 SARIF v2.1.0 中，`region.startLine`、`startColumn`、`endLine` 與 `endColumn` 全部都是從 **1 開始（1-based）**的正整數（`minimum: 1`）。數法就跟**一般大樓的樓層一樣（1 樓、2 樓），而不是工程師寫陣列時習慣的 0 樓**。如果你的自訂腳本包裝了輸出 0-based 行號或欄位的編譯器 / AST（抽象語法樹）解析器，在寫出 SARIF 之前務必加 `1`。

---

## 3. 最小合法 SARIF 2.1.0 JSON 範例

以下是一份最小且符合 JSON Schema 規範的 SARIF 2.1.0 內容，模擬 **[Opengrep](/zh-hant/blog/2026/12-opengrep-sast/)** 回報一筆嚴重的動態程式碼執行風險（`python.lang.security.audit.exec-detected`）。請留意四個實務細節：規則中繼資料集中於 `driver.rules[]`（法規手冊，並以 **CWE**——Common Weakness Enumeration，常見弱點列舉編號——標記弱點分類）、`security-severity` 以**字串**表示（`"9.1"`）、`partialFingerprints` 就像貼在每個臭蟲身上的**永久身分證貼紙**（就算你在它上方多加 10 行空行，儀表板依然認得這是同一個舊問題，不會誤判成「全新」警告而洗版），且 `region` 採用 **1-based** 座標。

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

若想在推送分支前於本機檢視或分類這份報告，可以直接使用官方 **VS Code SARIF Viewer** 擴充套件（`MS-SarifVSCode.sarif-viewer`），從結果面板一鍵跳轉到編輯器的第 42 行。

<figure class="mfig"><img src="/images/sarif-format/official-vscode-sarif-hero.avif" alt="VS Code SARIF Viewer 官方截圖，呈現分組後的靜態分析結果並直接連結至原始碼行號" width="1200" height="710" loading="lazy" /><figcaption><strong>在 VS Code 進行本機檢視與分類。</strong> 官方 <a href="https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer" target="_blank" rel="noopener noreferrer">SARIF Viewer</a> 擴充套件直接在 Visual Studio Code 內呈現規則說明、嚴重度等級、位置與呼叫流程。來源：<a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a>。</figcaption></figure>

---

## 4. SARIF 生態系工具管線

正因 SARIF 將**產生端（掃描器）**與**消費端（平台、檢視器、驗證工具）**解耦——就像統一規格的牆面插座，換插任何電器都不必重拉家裡的電線——團隊可以自由替換或疊加安全掃描器，而不必重寫下游的 CI/CD 整合流程。

<figure class="mfig"><img src="/images/sarif-format/fig02-sarif-ecosystem-pipeline.svg" alt="SARIF 生態系管線圖：從 Opengrep、CodeQL、Trivy、Gitleaks 等產生端經由 Schema 驗證工具進入 GitHub Code Scanning、GitLab、Azure DevOps 與 VS Code" width="960" height="400" loading="lazy" /><figcaption><strong>端到端 SARIF 管線。</strong> 各類掃描器產生標準化的 <code>.sarif</code> 產出，經過驗證工具與 SDK 檢查後，統一匯入程式碼託管平台的安全分頁與開發者 IDE。</figcaption></figure>

| 階段 | 代表性工具 | 在工作流程中的角色 |
| :--- | :--- | :--- |
| **產生端（掃描器）** | **[Opengrep](/zh-hant/blog/2026/12-opengrep-sast/)**（`--sarif`）、**Semgrep**、**CodeQL**、**Trivy**、**Gitleaks**、**Bandit**、**Checkov**、**ESLint** | 執行 SAST、SCA（軟體組成分析，相依套件掃描）、容器、IaC（基礎設施即程式碼）或機密掃描並輸出 `.sarif` 檔案。 |
| **驗證器與 SDK（軟體開發套件）** | **[`microsoft/sarif-sdk`](https://github.com/microsoft/sarif-sdk)**（`Sarif.Multitool`）、**[`microsoft/sarif-tools`](https://github.com/microsoft/sarif-tools)** | 依據 OASIS Schema 驗證、合併多次執行結果、轉換 SARIF v1/v2，或產生 HTML/CSV 摘要。 |
| **CI/CD 消費端** | **[GitHub Code Scanning](https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support)**（[`github/codeql-action`](https://github.com/github/codeql-action)）、**[GitLab SAST 工作流程](https://docs.gitlab.com/user/application_security/sast/)**、**[Azure DevOps `AdvancedSecurity-Publish@1`](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/advanced-security-publish-v1?view=azure-pipelines)** | 在 CI 期間匯入 SARIF、執行警告去重、於 Pull Request 標註問題並套用合併閘門政策。 |
| **檢視器（IDE）** | **[VS Code SARIF Viewer](https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer)**（`MS-SarifVSCode.sarif-viewer`） | 於編輯器內互動式檢視規則、嚴重度與多步驟 `codeFlows`。 |

在 GitHub Actions 中，上傳產生的 `.sarif` 檔案可使用 [`github/codeql-action`](https://github.com/github/codeql-action) 內的 `upload-sarif` Action：

```yaml
- name: Upload SARIF results to GitHub Code Scanning
  uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: results.sarif
```

---

## 5. GitHub Code Scanning 官方限制與 `security-severity`

GitHub Code Scanning 是目前全球最常見的 SARIF v2.1.0 消費端，並對檔案匯入訂有**明確的上限**以及 `security-severity` 的**數值字串對應標準**。你可以把上傳上限想像成**一個「真空壓縮後再過秤」的快遞紙箱**：GitHub 計算的是 gzip 壓縮後的體積，而不是未壓縮的純文字大小；而且**如果你一口氣塞進 25,000 張問題單，收件櫃檯只會保留最緊急的前 5,000 張**。超過硬性上限會導致上傳遭拒，或使低嚴重度的發現被截斷。

<figure class="mfig"><img src="/images/sarif-format/fig03-github-limits-severity.svg" alt="GitHub Code Scanning SARIF 匯入上限與 security-severity 字串對應圖（從 None 0.0 到 Critical 大於 9.0）" width="960" height="400" loading="lazy" /><figcaption><strong>GitHub Code Scanning 匯入護欄。</strong> 數量上限保障平台處理效能，而 <code>properties["security-severity"]</code> 則將類似 CVSS（通用漏洞評分系統）的字串分數對應至 Critical、High、Medium、Low 與 None 標籤。</figcaption></figure>

### 官方匯入上限一覽

| SARIF 限制項目 | 官方上限 | 超過時之行為 |
| :--- | :--- | :--- |
| **Gzip 壓縮後上傳大小** | **10 MB** | 拒絕上傳（系統檢查 gzip 壓縮後體積） |
| **單一檔案 `runs` 數量** | **20** | 拒絕上傳／多餘 run 不予處理 |
| **單一 run 的 `results` 數量** | **25,000** | 依嚴重度截斷保留前 **5,000** 筆 |
| **單一 run 的 `rules` 數量** | **25,000** | 超過上限導致拒絕 |
| **單一 run 的工具擴充（tool extensions）** | **100** | 超過上限導致拒絕 |
| **單一 result 的 Thread Flow Locations** | **10,000** | 截斷保留 **1,000** 筆 |
| **單一 result 的 Locations** | **1,000** | 截斷保留 **100** 筆 |
| **單一 rule 的 Tags** | **20** | 截斷保留 **10** 個 |
| **單一儲存庫警告上限（Alert limit）** | **1,000,000** | 儲存庫警告總數上限 |

### `security-severity` 字串對應表

當規則代表安全漏洞時，GitHub 會讀取 `rule.properties["security-severity"]`（代表小數分數的**字串**），以顯示安全嚴重度標籤並供篩選使用。如果 SARIF 的 `level`（`error`、`warning`、`note`）像是寫著**「注意」的一般警示牌**，那麼 `security-severity` 就是**類似地震規模的危險指數表，從 `"0.1"` 一路量到 `"10.0"`**（`"0.0"` 代表無風險）：

| 嚴重度標籤 | `security-severity` 範圍（字串） | 範例值 |
| :--- | :--- | :--- |
| **Critical（嚴重）** | **`> 9.0`** | `"9.1"`、`"9.8"` |
| **High（高）** | **`7.0–8.9`** | `"7.5"`、`"8.8"` |
| **Medium（中）** | **`4.0–6.9`** | `"5.3"`、`"6.4"` |
| **Low（低）** | **`0.1–3.9`** | `"2.1"`、`"3.7"` |
| **None（無）** | **`0.0`** | `"0.0"` |

*（參考文件：[SARIF support for code scanning — GitHub Docs](https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support) 與 [Uploading a SARIF file to GitHub](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/integrate-with-existing-tools/upload-sarif-file)。）*

---

## 6. 七個常見踩坑與誤解

大多數失敗的 SARIF 上傳都源自少數反覆出現的錯誤。在推出自訂轉換器或 CI 管線之前，先核對這七點能省下數小時的除錯時間：

1. **0-based 與 1-based 行號／欄號混淆：** SARIF 的 `region` 欄位（`startLine`、`startColumn`、`endLine`、`endColumn`）嚴格採用 **1-based**——像一般大樓樓層（1 樓、2 樓），不是陣列從 0 開始數。直接填入 0-based 的 AST 偏移量會讓編輯器反白錯位一行，甚至在行號 `0` 時直接驗證失敗。
2. **缺少 `partialFingerprints` 導致警告不斷重開：** 把 `partialFingerprints` 想成每個臭蟲的**永久身分證貼紙**。若沒有這個欄位，只要在有問題的函式上方多加 10 行空行，GitHub Code Scanning 就可能關閉舊警告並另開一筆「新」警告，洗掉原本的分類紀錄。
3. **在 `artifactLocation.uri` 使用 Windows 反斜線：** URI 必須使用相對於儲存庫根目錄的**正斜線**（`/`），例如 `src/app/runner.py`，絕不可寫成 `src\app\runner.py`。反斜線會導致平台無法將警告正確對應到 Pull Request diff。
4. **將原始檔大小誤認為 10 MB gzip 上限：** GitHub 的 **10 MB** 上傳上限就像**真空壓縮後再秤重的快遞紙箱**——它計算的是 **gzip 壓縮後**的大小，而不是未壓縮的 JSON。一份重複結構多的 45 MB JSON 壓縮後常小於 10 MB，但仍需留意單一 run 25,000 筆結果的上限（超過後系統只保留最緊急的前 5,000 筆）。
5. **`security-severity` 傳入數字而非字串：** GitHub 預期的是 `"security-severity": "9.1"`，而**不是** `"security-severity": 9.1`。傳入未加引號的浮點數可能導致消費端直接忽略該安全分數。
6. **留下空的必填字串：** 例如 `message.text`、`ruleId` 或 `tool.driver.name` 都必須是非空字串。填入 `""` 作為佔位符會無法通過嚴格的 Schema 驗證或匯入檢查。
7. **混淆 `level` 與 `security-severity`：** 在 SARIF 中，`level`（`error`、`warning`、`note`、`none`）就像是寫著**「注意」的一般警示牌**（一般診斷層級，類似編譯器錯誤或提示），而 `properties["security-severity"]` 才是**地震規模／危險指數表**（`0.0`–`10.0`）。除非明確將 `security-severity` 設為大於 `9.0`，否則即使規則輸出 `level: "error"` 也不會被標記為 Critical。

---

## 7. 上線前快速驗證清單

將新掃描器整合進 CI/CD 之前，建議先對範例 `.sarif` 檔案執行一次快速檢查：

- 確認 `"version": "2.1.0"` 且檔案採用合法 UTF-8 編碼。
- 使用 [`sarif-schema-2.1.0.json`](https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json) 驗證結構，或執行 [`microsoft/sarif-sdk`](https://github.com/microsoft/sarif-sdk) 提供的 `Sarif.Multitool`。
- 確認每筆 `result.ruleId` 都能對應到 `run.tool.driver.rules[]` 中的條目（若預期產生安全警告，請確保 `security-severity` 為字串格式）。
- 檢查 `artifactLocation.uri` 是否使用正斜線，以及 `region` 座標是否皆為 1-based。
- 檢查 gzip 壓縮後大小（`gzip -c results.sarif | wc -c`）與各項計數是否符合 GitHub 上限（gzip 後 10 MB、20 runs、每個 run 25,000 筆結果／規則）。

<p class="mfig-source-note"><strong>完整原始資料來源（Complete Primary Sources）：</strong><br /><a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01 (Complete)</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Errata 01</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 OASIS Standard (27 March 2020)</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF v2.1.0 Errata 01 JSON Schema (OASIS)</a> · <a href="https://json.schemastore.org/sarif-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF 2.1.0 JSON Schema (SchemaStore)</a> · <a href="https://github.com/oasis-tcs/sarif-spec" target="_blank" rel="noopener noreferrer">oasis-tcs/sarif-spec</a> · <a href="https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support" target="_blank" rel="noopener noreferrer">SARIF support for code scanning (GitHub Docs)</a> · <a href="https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/integrate-with-existing-tools/upload-sarif-file" target="_blank" rel="noopener noreferrer">Uploading a SARIF file to GitHub (GitHub Docs)</a> · <a href="https://github.com/github/codeql-action" target="_blank" rel="noopener noreferrer">github/codeql-action</a> · <a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a> · <a href="https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer" target="_blank" rel="noopener noreferrer">SARIF Viewer — Visual Studio Marketplace</a> · <a href="https://github.com/microsoft/sarif-sdk" target="_blank" rel="noopener noreferrer">microsoft/sarif-sdk</a> · <a href="https://github.com/microsoft/sarif-tools" target="_blank" rel="noopener noreferrer">microsoft/sarif-tools</a> · <a href="https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/advanced-security-publish-v1?view=azure-pipelines" target="_blank" rel="noopener noreferrer">AdvancedSecurity-Publish@1 (Azure DevOps)</a> · <a href="https://docs.gitlab.com/user/application_security/sast/" target="_blank" rel="noopener noreferrer">Static Application Security Testing (SAST) — GitLab Docs</a>.</p>
