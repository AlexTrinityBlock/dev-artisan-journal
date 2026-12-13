---
title: "CycloneDX VEX 完整解析：以機器可讀的可利用性聲明終結 SBOM 告警疲勞"
description: "深入解析 OWASP CycloneDX VEX（Vulnerability Exploitability eXchange）：為何只有 SBOM 會造成告警疲勞、VEX 與 VDR 的差異、CycloneDX 1.6/1.7 的 6 種分析狀態與 9 種理由代碼、透過 BOM-Link（urn:cdx）分離管理、完整 JSON 範例，以及與 OpenVEX、CSAF 的比較。"
pubDate: 2026-12-06T10:02:01+01:00
category: "Security"
tags: ["CycloneDX", "VEX", "SBOM", "Supply Chain Security", "Vulnerability Management", "OWASP", "DevSecOps"]
keywords: ["CycloneDX VEX", "OWASP CycloneDX 1.7", "SBOM", "BOM-Link urn:cdx", "OpenVEX", "CSAF", "軟體供應鏈安全", "DevSecOps", "漏洞管理", "資安架構師"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "CycloneDX VEX 文章封面，結合 CycloneDX 官方標誌與 OWASP SBOM 權威指南縮圖"
---

# CycloneDX VEX 完整解析：以機器可讀的可利用性聲明終結 SBOM 告警疲勞

過去幾年間，**SBOM（Software Bill of Materials，軟體物料清單）**已從合規加分項演變為企業軟體採購、美國行政命令 EO 14028 與歐盟《網路韌性法案》（CRA）的基礎門檻。然而，當安全團隊實際將大量 SBOM 匯入漏洞掃描器或相依性管理平台後，卻普遍遭遇了另一個棘手問題：**告警疲勞（Alert Fatigue）**。一份包含數百個開源套件的 SBOM，往往會在建置完成的瞬間觸發數十甚至上百筆 CVE 告警——但其中絕大多數漏洞在特定產品的實際組態、編譯方式與執行路徑下根本**無法被利用（Not Exploitable）**。**OWASP CycloneDX VEX（Vulnerability Exploitability eXchange，漏洞可利用性交換）**正是為了解決這個資訊落差而生：它讓軟體供應商與產品安全團隊能以標準化、機器可讀的格式，明確宣告某個已知漏洞在特定產品脈絡下究竟「是否真正受影響」，將脆弱性管理從盲目修補轉向精準的風險處置。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文與規範文件</span> <a href="https://cyclonedx.org/capabilities/vex/">CycloneDX VEX Capability</a> · <a href="https://cyclonedx.org/capabilities/vdr/">CycloneDX VDR Capability</a> · <a href="https://cyclonedx.org/capabilities/bomlink/">CycloneDX BOM-Link Capability</a> · <a href="https://cyclonedx.org/docs/1.6/json/">CycloneDX 1.6 JSON Reference</a> · <a href="https://cyclonedx.org/use-cases/security/">VDR vs VEX Comparison</a> · <a href="https://www.cisa.gov/resources-tools/resources/minimum-requirements-vulnerability-exploitability-exchange-vex">Minimum Requirements for Vulnerability Exploitability eXchange (VEX)</a> · <a href="https://github.com/CycloneDX/bom-examples/tree/master/VEX">CycloneDX VEX Examples</a></p>

<figure class="fig">
<img src="/images/cyclonedx-vex/fig01-object-type-overview.avif" alt="OWASP CycloneDX 官方文件頂層物件模型總覽，涵蓋 Metadata、Components、Services、Dependencies 與 Vulnerabilities 等核心區塊" width="1200" height="150" loading="lazy" />
<figcaption>圖 1：CycloneDX 核心文件物件模型總覽。漏洞與可利用性聲明皆透過頂層 <code>vulnerabilities</code> 陣列與元件、服務建立關聯。（來源：<a href="https://cyclonedx.org/docs/1.6/json/">CycloneDX 1.6 JSON Reference</a>）</figcaption>
</figure>

---

## 1. 為何只有 SBOM 會造成告警疲勞？

SBOM 的本質是一份靜態的「成分清單」，記錄某個軟體製品在建置當下包含了哪些元件、版本與相依關係（例如透過 `purl` 或 `cpe` 識別）。當自動化掃描器讀取 SBOM 並比對 NVD、OSV 或 GitHub Advisory 資料庫時，採用的邏輯非常單純：**只要版本區間命中，就一律標記為潛在風險**。

這種「僅依元件版本比對」的機制在實務上會產生大量雜訊，主要原因包括：

- **脆弱函式未被呼叫（Unreachable Code Path）：** 應用程式雖然引入了某個含 CVE 的第三方函式庫，但實際程式碼從未呼叫到存在漏洞的 API 或模組。
- **未啟用特定組態或選用相依（Configuration / Dependency Gating）：** 漏洞僅在啟用特定功能旗標、非預設設定或搭配特定外掛套件時才會觸發。
- **編譯期與執行期防護（Compiler & Runtime Mitigations）：** 透過編譯器加固（如 Stack Canary、PIE、CFI）、容器最小化權限、WAF 或網路邊界隔離，使攻擊鏈無法成立。
- **上游發行版反向移植修補（Backported Patches）：** Linux 發行版（如 Debian、RHEL、Alpine）常維持舊版號但已將安全修補反向移植進套件中，導致純看版號的掃描器誤判。

若缺乏機器可讀的補充說明，下游客戶的資安與維運團隊只能重複寫信詢問供應商，或被迫針對毫無實際風險的 CVE 進行無止盡的工單追蹤。**VEX 的核心價值，就是為 SBOM 補上「可利用性脈絡（Exploitability Context）」**：由最具備該產品內部知識的軟體供應商、PSIRT（產品安全事件應變團隊）或 AppSec 工程師，針對特定元件與漏洞發出可驗證、可自動化的狀態聲明。

---

## 2. VEX 與 VDR 的關鍵差異

在 CycloneDX 生態系中，常會同時看到 **VDR（Vulnerability Disclosure Report，漏洞揭露報告）** 與 **VEX（Vulnerability Exploitability eXchange）**。兩者在 CycloneDX Schema 中共用同一套 `vulnerabilities[]` 資料模型，但兩者的**目的、涵蓋範圍與受眾預期**截然不同：

| 比較維度 | VDR（漏洞揭露報告） | VEX（漏洞可利用性交換） |
| :--- | :--- | :--- |
| **核心目的** | 揭露已知或新發現且**確實影響**產品的所有漏洞與修補計畫 | 針對特定已知漏洞，明確宣告其在產品脈絡下**是否可被利用** |
| **資訊完整性** | **完整性宣告（Complete）：** 代表供應商目前掌握、影響該產品版本的完整已知漏洞清單 | **聚焦性聲明（Targeted）：** 通常只針對特定關注的 CVE（特別是「不受影響」的負面聲明）進行澄清 |
| **漏洞來源** | 涵蓋公開 CVE，以及供應商內部發現、尚未取得 CVE 編號的第一方私有漏洞 | 幾乎全數聚焦於已公開追蹤的第三方或開源漏洞（如 CVE、GHSA） |
| **主要焦點** | 風險透明度、嚴重度評估（CVSS/EPSS）與修復時程規劃 | 消除掃描器誤報與雜訊，加速下游客戶的脆弱性分流（Triage） |
| **對應標準** | 對齊 **ISO/IEC 29147** 等傳統安全公告與漏洞揭露實務 | 對齊 **CISA Minimum Requirements for VEX** 與供應鏈自動化交換規範 |

實務上，**VDR 與 VEX 並非二選一，而是互補關係**：供應商可透過 VDR 發布整體產品版本的已知受影響清單與修補路徑，同時透過 VEX 快速針對高關注度的零時差漏洞（Zero-Day）或客戶掃描報告中的大量誤報，提供具技術理由的 `not_affected` 聲明。

<figure class="fig">
<img src="/images/cyclonedx-vex/fig02-vulnerabilities-model.avif" alt="CycloneDX Vulnerabilities 物件資料結構圖，顯示 id、source、ratings、analysis 與 affects 等核心子欄位" width="1200" height="99" loading="lazy" />
<figcaption>圖 2：CycloneDX <code>vulnerabilities[]</code> 資料模型架構，將漏洞識別碼、評級（<code>ratings</code>）、可利用性分析（<code>analysis</code>）與受影響標的（<code>affects</code>）整合於同一結構中。（來源：<a href="https://cyclonedx.org/capabilities/vex/">CycloneDX VEX Capability</a>）</figcaption>
</figure>

---

## 3. CycloneDX 1.6 / 1.7 漏洞分析模型：6 種狀態、9 種理由與 5 種回應

美國網路安全暨基礎設施安全局（CISA）在《Minimum Requirements for Vulnerability Exploitability eXchange (VEX)》中定義了四種跨格式共通的基本狀態：`not_affected`、`affected`、`fixed` 與 `under_investigation`。**CycloneDX（1.5 / 1.6 及 1.7）** 在 `vulnerabilities[].analysis` 物件中進一步細化這套語意，提供更精準的工程分流能力：

<figure class="fig">
<img src="/images/cyclonedx-vex/vex-state-justification-matrix.svg" alt="CISA VEX 四大基本狀態與 CycloneDX 1.6 六種 analysis.state、九種 justification 代碼及五種 response 回應動作的對應矩陣圖" width="960" height="440" loading="lazy" />
<figcaption>圖 3：CISA VEX 四大狀態對應至 CycloneDX <code>analysis.state</code>（6 種狀態）、<code>justification</code>（9 種理由代碼）與 <code>response</code>（5 種處置動作）的完整語意矩陣。</figcaption>
</figure>

### 3.1 六種 `analysis.state` 分析狀態

1. **`not_affected`**：元件確實存在於產品中，但經過工程分析後確認該漏洞無法在產品脈絡下被利用。依規範必須搭配 `justification` 或 `detail` 說明原因。
2. **`false_positive`**：掃描器或自動化比對工具發生誤判（例如套件名稱撞名、CPE 錯誤配對或版本比對邏輯缺陷），該漏洞實際上並不適用於該元件。
3. **`exploitable`**：已確認漏洞程式碼存在、路徑可達且具備實際影響力，需搭配 `response` 說明後續處置方式（對應 CISA 的 `affected`）。
4. **`resolved`**：漏洞先前曾存在於該產品中，但已透過升級元件或套用修補程式完成修復（對應 CISA 的 `fixed`）。
5. **`resolved_with_pedigree`**：漏洞已透過**反向移植（Backport）或供應商客製修補**解決，即使元件版號看起來仍屬於受影響區間；相關修補 commit 與 diff 紀錄可追蹤於元件的 `pedigree.commits[]` 中。
6. **`in_triage`**：產品安全團隊正在評估可達性、影響範圍與緩解條件的初始調査狀態（對應 CISA 的 `under_investigation`）。

### 3.2 九種 `analysis.justification` 理由代碼（用於 `not_affected`）

當 `state` 設為 `not_affected` 時，CycloneDX 提供 9 個標準化的理由枚舉值，讓下游系統得以自動化驗證並稽核免除原因：

| 理由代碼（`justification`） | 技術含義與適用情境 |
| :--- | :--- |
| **`code_not_present`** | 漏洞所在的程式碼檔案、函式或模組在編譯／打包時已被排除或未包含於最終產物中。 |
| **`code_not_reachable`** | 漏洞程式碼雖存在於二進位檔或依賴樹中，但應用程式的執行路徑永遠不會觸及該區段。 |
| **`requires_configuration`** | 漏洞僅在特定非預設組態下才會觸發，而產品已固定採用安全組態或禁止變更該選項。 |
| **`requires_dependency`** | 漏洞需要搭配另一個未安裝或未引入的外部相依元件才能被利用。 |
| **`requires_environment`** | 漏洞僅在特定作業系統、硬體架構或執行環境下成立，與產品實際部署環境不符。 |
| **`protected_by_compiler`** | 編譯期安全機制（例如 ASLR、Stack Canary、Bounds Checking）已阻斷該漏洞的利用向量。 |
| **`protected_at_runtime`** | 執行期防護機制（如 JVM SecurityManager、沙箱隔離、seccomp/AppArmor）使攻擊無法成功。 |
| **`protected_at_perimeter`** | 網路邊界或閘道防護（如 WAF、API Gateway、Ingress 過濾規則）在流量進入前即已攔截惡意負載。 |
| **`protected_by_mitigating_control`** | 產品架構或外圍存在其他補償性控制措施，有效降低或消除該漏洞的實際可利用性。 |

### 3.3 五種 `analysis.response` 處置動作（用於 `exploitable`）

當狀態為 `exploitable` 時，供應商可透過 `response` 陣列明確告知使用端應採取的對應行動：

- **`can_not_fix`**：因技術限制、上游停止維護或硬體相依性，目前無法提供修復程式。
- **`will_not_fix`**：評估後決定不進行修補（例如影響極低或產品已進入生命週期終止階段）。
- **`update`**：建議升級至指定的新版本元件或套用官方更新。
- **`rollback`**：建議將受影響元件或產品回退至尚未引入該漏洞的舊版本。
- **`workaround_available`**：雖尚未發布正式修補，但已有可行的暫時性緩解措施或組態調整方案（建議搭配 `detail` 說明步驟）。

---

## 4. 內嵌式 VEX 與分離式 VEX：透過 BOM-Link（`urn:cdx`）實現獨立管理

在架構設計上，CycloneDX 支援兩種發布 VEX 的模式：**內嵌式（Embedded VEX）** 與 **分離式（Decoupled Standalone VEX + BOM-Link）**。

<figure class="fig">
<img src="/images/cyclonedx-vex/vex-sbom-bomlink-flow.svg" alt="內嵌式 VEX 與分離式 VEX 搭配 BOM-Link 架構對比圖，展示 urn:cdx URN 如何將動態更新的 vex.json 連結至不可變的 sbom.json" width="960" height="380" loading="lazy" />
<figcaption>圖 4：內嵌式 VEX 與分離式 VEX 架構對比。透過 CycloneDX BOM-Link（<code>urn:cdx</code>），團隊無須重新簽章不可變的建置期 SBOM，即可持續發布更新的 VEX 分析文件。</figcaption>
</figure>

### 為何大型團隊偏好分離式 VEX？

1. **生命週期頻率不同：** SBOM 是軟體建置當下的**靜態快照**，一旦軟體釋出並完成數位簽章（如 Sigstore Cosign / SLSA Provenance），其雜湊值與內容就應該保持不可變（Immutable）。相對地，VEX 資訊會隨著**新 CVE 每天不斷揭露**而頻繁變動（從 `in_triage` 轉為 `not_affected` 或 `resolved`）。
2. **避免破壞釋出產物雜湊：** 若採用內嵌式 VEX，每次只要新增一筆 CVE 分析，就必須修改並重新產生整份 SBOM、連帶使原有的簽章與內容定址雜湊失效。
3. **跨系統獨立分發：** 透過分離式 VEX，CI/CD 管線只需在建置時產出一次 `sbom.json`，而資安團隊或 PSIRT 則可在獨立的儲存庫或 API 端點持續更新 `vex.json`。

實現分離式管理的關鍵技術，就是符合 **RFC 8141** 規範的 **CycloneDX BOM-Link**，其標準 URN 語法為：

```text
urn:cdx:<serialNumber>/<version>#<bom-ref>
```

- **`<serialNumber>`**：目標 SBOM 文件的 RFC 4122 UUID（去掉 `urn:uuid:` 前綴，例如 `3e671687-395b-41f5-a30f-a58921a69b79`）。
- **`<version>`**：目標 SBOM 的整數版本號（例如 `1`）。
- **`#<bom-ref>`**（選填）：精準指向目標 SBOM 內某個特定元件、服務或漏洞的 `bom-ref` 識別碼；若省略 `#bom-ref`，則代表關聯至整份 SBOM 文件。

---

## 5. 實戰完整 CycloneDX 1.6 JSON VEX 範例

以下是一份符合 **CycloneDX 1.6 JSON Schema** 的獨立 VEX 文件範例，示範如何透過 `urn:cdx` BOM-Link 精準引用外部 SBOM 中的兩個元件，並分別宣告 `not_affected`（含理由代碼）與 `exploitable`（含處置建議與分析時間戳記）：

```json
{
  "$schema": "http://cyclonedx.org/schema/bom-1.6.schema.json",
  "bomFormat": "CycloneDX",
  "specVersion": "1.6",
  "serialNumber": "urn:uuid:8f4e2a10-7b6c-4d3e-9a12-4c8b0e5d1f90",
  "version": 1,
  "metadata": {
    "timestamp": "2026-12-06T08:00:00Z",
    "authors": [
      {
        "name": "Example Corp PSIRT",
        "email": "psirt@example.com"
      }
    ]
  },
  "vulnerabilities": [
    {
      "id": "CVE-2024-21626",
      "source": {
        "name": "NVD",
        "url": "https://nvd.nist.gov/vuln/detail/CVE-2024-21626"
      },
      "analysis": {
        "state": "not_affected",
        "justification": "code_not_reachable",
        "detail": "The container runtime image includes runc only as a build-time tool; the vulnerable working-directory file descriptor path is never invoked at runtime.",
        "firstIssued": "2026-12-01T10:15:00Z",
        "lastUpdated": "2026-12-06T07:45:00Z"
      },
      "affects": [
        {
          "ref": "urn:cdx:3e671687-395b-41f5-a30f-a58921a69b79/1#pkg:golang/github.com/opencontainers/runc@v1.1.11"
        }
      ]
    },
    {
      "id": "CVE-2024-3094",
      "source": {
        "name": "NVD",
        "url": "https://nvd.nist.gov/vuln/detail/CVE-2024-3094"
      },
      "analysis": {
        "state": "exploitable",
        "response": [
          "update",
          "workaround_available"
        ],
        "detail": "Upgrade liblzma to 5.6.2+ or apply the published vendor hotfix image; disable SSH daemon exposure on untrusted networks as an interim workaround.",
        "firstIssued": "2026-12-02T09:00:00Z",
        "lastUpdated": "2026-12-06T07:50:00Z"
      },
      "affects": [
        {
          "ref": "urn:cdx:3e671687-395b-41f5-a30f-a58921a69b79/1#pkg:deb/debian/xz-utils@5.6.0-0.2?arch=amd64"
        }
      ]
    }
  ]
}
```

從這份範例可以觀察幾個實作細節：
- **獨立文件無須重複 `components[]`：** 整份 VEX JSON 不必複製原始 SBOM 的數百個元件清單，僅需透過 `affects[].ref` 內的 `urn:cdx:<uuid>/<version>#<bom-ref>` 即可完成精準綁定。
- **可稽核的時間軌跡：** `analysis.firstIssued` 與 `analysis.lastUpdated` 滿足 CISA VEX Minimum Requirements 對聲明生命週期追蹤的強制要求。
- **人類與機器雙重可讀：** `state`、`justification` 與 `response` 提供自動化政策引擎（如 Dependency-Track、Trivy 或 Grype）進行閘門放行或阻斷判斷，而 `detail` 則為資安稽核人員保留清楚的技術脈絡說明。

---

## 6. VEX 格式生態系比較：CycloneDX VEX vs. OpenVEX vs. CSAF

目前國際軟體供應鏈安全社群主要有三大 VEX 實作標準：**OWASP CycloneDX VEX**、**[OpenVEX](https://github.com/openvex/spec)**（由 Chainguard 與 Linux Foundation / OpenSSF 推動）以及 **[OASIS CSAF 2.0](https://docs.oasis-open.org/csaf/csaf/v2.0/csaf-v2.0.html)**（Common Security Advisory Framework，VEX Profile）。三者在設計哲學與適用場景上各有強項：

| 比較項目 | OWASP CycloneDX VEX | OpenVEX | OASIS CSAF 2.0 (VEX Profile) |
| :--- | :--- | :--- | :--- |
| **定位與起源** | OWASP / Ecma-424 完整 xBOM 標準生態系的一環 | 專注於極簡、輕量化 VEX 交換的獨立 JSON-LD 規範 | 由 OASIS 維護的企業級機器可讀安全公告標準 |
| **與 SBOM 的整合度** | **極高：** 原生支援內嵌於 SBOM 或透過 `urn:cdx` BOM-Link 關聯；不依賴特定工具鏈即可共用同一套元件模型 | **鬆耦合：** 主要透過 `purl` 或 OCI image digest 關聯外部 SBOM，本身不包含元件清單 | **鬆耦合：** 透過 `product_tree` 描述產品與元件（常用 CPE / PURL），文件結構相對龐大 |
| **支援的狀態模型** | 6 種 `analysis.state` + 9 種 `justification` + 5 種 `response`（涵蓋 `false_positive` 與 `resolved_with_pedigree`） | 嚴格對齊 CISA 4 種狀態（`not_affected`、`affected`、`fixed`、`under_investigation`）與 5 種核心理由 | 對齊 CISA 4 種狀態（`known_not_affected`、`known_affected`、`fixed`、`under_investigation`）與標準理由碼 |
| **格式複雜度與學習曲線** | 中等（若團隊已採用 CycloneDX SBOM，幾乎零額外學習成本） | **最低：** Schema 極為精簡，適合在容器建置管線中快速產生與串流處理 | **較高：** 欄位階層深且嚴謹，偏向大型軟體廠商與國家 CERT 機構發布正式安全公告 |
| **主流工具支援** | OWASP Dependency-Track、Trivy、Grype、cdxgen、Syft | Trivy、Grype、vexctl、Chainguard / Wolfi 生態系 | Red Hat、Cisco、Siemens 等大型設備與企業軟體供應商 |

### 選型建議

- **已全面導入 CycloneDX SBOM 的研發與 DevSecOps 團隊：** 直接採用 **CycloneDX VEX + BOM-Link** 是最自然且低摩擦的選擇，能讓 SBOM、VDR、VEX 與簽章驗證（Attestations）維持在單一標準、單一 Schema 與同一套工具鏈（如 Dependency-Track）內運作。
- **專注於容器映像檔與極簡雲端原生管線：** 若只需針對 OCI Image 發布輕量級 `not_affected` 聲明且不希望依賴完整 BOM 規範，**OpenVEX** 具備極佳的簡潔性。
- **傳統大型硬體／企業軟體供應商與 CERT：** 若現有 PSIRT 流程本就基於 **CSAF 2.0** 發布安全公告，則可沿用 CSAF VEX Profile 維持法規與公告系統的統一。

透過將 CycloneDX VEX 納入 CI/CD 與產品安全事件回應（PSIRT）流程，企業不再需要讓工程師在數百筆無害的 CVE 告警中大海撈針，而是能將有限的修補資源真正集中於那少數 `exploitable` 的關鍵風險上，實現可稽核、可自動化的現代軟體供應鏈防禦。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料與主要原文連結</span> <a href="https://cyclonedx.org/capabilities/vex/">CycloneDX VEX Capability</a> · <a href="https://cyclonedx.org/capabilities/vdr/">CycloneDX VDR Capability</a> · <a href="https://cyclonedx.org/capabilities/bomlink/">CycloneDX BOM-Link Capability</a> · <a href="https://cyclonedx.org/docs/1.6/json/">CycloneDX 1.6 JSON Reference</a> · <a href="https://cyclonedx.org/use-cases/security/">VDR vs VEX Comparison</a> · <a href="https://www.cisa.gov/resources-tools/resources/minimum-requirements-vulnerability-exploitability-exchange-vex">Minimum Requirements for Vulnerability Exploitability eXchange (VEX)</a> · <a href="https://github.com/CycloneDX/bom-examples/tree/master/VEX">CycloneDX VEX Examples</a> · <a href="https://github.com/openvex/spec">OpenVEX Specification</a> · <a href="https://docs.oasis-open.org/csaf/csaf/v2.0/csaf-v2.0.html">OASIS CSAF 2.0 Specification</a></p>
