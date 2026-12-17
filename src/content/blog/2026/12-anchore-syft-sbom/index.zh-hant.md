---
title: "Anchore Syft 深度解析：v1.58.0 架構、Cataloger 引擎與生產級 SBOM 管線實戰"
description: "深入剖析 Anchore Syft v1.58.0 的核心原理與工程實務：Stereoscope 容器圖層解析、並行 OS 與程式語言 Cataloger 如何提取 PURL 與 CPE、CycloneDX 與 SPDX 編碼轉換、in-toto/Cosign 簽章證明，以及 Syft + Grype 解耦式 CI/CD 安全管線。"
pubDate: 2026-12-17T09:55:00+01:00
category: "Security"
tags: ["Syft", "SBOM", "供應鏈安全", "CycloneDX", "SPDX", "容器安全", "DevSecOps", "Anchore"]
keywords: ["Anchore Syft", "Syft v1.58.0", "SBOM", "Software Bill of Materials", "CycloneDX", "SPDX", "PURL", "Package URL", "CPE", "Common Platform Enumeration", "Stereoscope", "Grype", "Cosign", "in-toto", "DSSE", "OCI", "Supply Chain Security", "Container Security", "DevSecOps", "SLSA"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Anchore Syft v1.58.0 深度解析文章封面，呈現容器圖層解析、SBOM 軟體物料清單生成與 CycloneDX/SPDX 輸出架構"
---

當上游開源套件爆出零時差漏洞（Zero-Day），或合規客戶要求提供產品內部所有元件的完整清單時，靠人工猜測容器映像檔（Container Image）裡包了什麼早已行不通。**Anchore Syft**（`anchore/syft`，採用 Apache-2.0 授權、以 Go 語言開發、在 GitHub 擁有超過 10,000 顆星）是一套開源的命令列介面（Command-Line Interface，簡稱 `CLI`）工具與 Go 函式庫，專門用來為容器映像檔、檔案系統與封存檔生成**軟體物料清單（Software Bill of Materials，簡稱 `SBOM`）**——一份結構化、機器可讀的清單，完整記錄作業系統套件、程式語言相依套件、二進位執行檔與 AI 模型權重等所有組成元件。於 2026 年 12 月 16 日釋出的 **Syft `v1.58.0`**，結合了 `stereoscope v0.4.3` 映像檔圖層解析引擎、全新 `syft cataloger list` 檢視介面、`arm64` Linux 核心目錄器修復，以及針對 Go、Swift 與 Node.js 套件偵測的多項精進。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://github.com/anchore/syft" target="_blank" rel="noopener noreferrer">anchore/syft (GitHub Repository)</a> · <a href="https://github.com/anchore/syft/releases/tag/v1.58.0" target="_blank" rel="noopener noreferrer">Syft v1.58.0 Release Notes</a> · <a href="https://oss.anchore.com/docs/" target="_blank" rel="noopener noreferrer">Anchore OSS Documentation</a> · <a href="https://oss.anchore.com/docs/guides/sbom/getting-started/" target="_blank" rel="noopener noreferrer">Syft Getting Started Guide</a> · <a href="https://oss.anchore.com/docs/guides/sbom/scan-targets/" target="_blank" rel="noopener noreferrer">Syft Scan Targets</a> · <a href="https://oss.anchore.com/docs/guides/sbom/formats/" target="_blank" rel="noopener noreferrer">Syft Output Formats</a> · <a href="https://oss.anchore.com/docs/guides/sbom/conversion/" target="_blank" rel="noopener noreferrer">Syft Format Conversion</a> · <a href="https://oss.anchore.com/docs/capabilities/all-packages/" target="_blank" rel="noopener noreferrer">Syft Supported Packages</a> · <a href="https://oss.anchore.com/docs/reference/syft/cli/" target="_blank" rel="noopener noreferrer">Syft CLI Reference</a> · <a href="https://anchore.com/opensource/" target="_blank" rel="noopener noreferrer">Anchore Open Source</a></p>

Syft 的核心哲學在於將「**產物內含什麼元件**」與「**當下有哪些已知漏洞**」徹底解耦，而不是將清單探索綁死在每日變動的漏洞資料庫上。這種解耦設計讓 SBOM 生成過程極為快速、具備決定性（Deterministic），且完全支援離線執行；而下游工具如 **Grype**（Anchore 推出的開源漏洞掃描器）則可在未來任何時間點，直接針對已保存的 SBOM 進行**常見漏洞與披露（Common Vulnerabilities and Exposures，簡稱 `CVE`）**比對。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/official-gen-sbom.avif" alt="Anchore 官方視覺圖，說明從容器映像檔、檔案系統與封存檔生成標準化 CycloneDX 與 SPDX 格式 SBOM 的流程" width="1368" height="768" loading="eager" /><figcaption>FIG 01 // 從容器映像檔與建置產物生成標準化、機器可讀的軟體物料清單（SBOM）。來源：Anchore Open Source 官方文件。</figcaption></figure>

---

## 1. 為什麼需要 Syft：解耦式盤點與法規合規

隨著軟體供應鏈安全規範日益嚴格——包括**美國第 14028 號行政命令（Executive Order 14028，簡稱 `EO 14028`）**以及**美國國家電信暨資訊管理局（National Telecommunications and Information Administration，簡稱 `NTIA`）**所定義的 SBOM 最低組成要素——軟體發行商必須在交付產品時附上可驗證的元件清單。

然而在實務上，工程團隊常面臨兩大痛點：

1. **多層容器映像檔的不透明性：** 一個生產環境容器映像檔通常由基礎作業系統（如 `FROM alpine` 或 `debian`）、語言執行環境、編譯後二進位檔與建置快取堆疊在數十個**開放容器倡議（Open Container Initiative，簡稱 `OCI`）**圖層中。若只檢查最終執行中的容器，往往會遺漏歷史圖層或建置階段殘留的檔案。
2. **漏洞掃描結果迅速過期：** 如果持續整合（Continuous Integration，簡稱 `CI`）管線只在建置當下執行一次漏洞掃描並丟棄底層元件清單，半年後當新 CVE 爆發時，團隊便無法在不重新拉取（Pull）與重掃所有歷史映像檔的情況下回答「*我們是否受影響？*」。

Syft 透過產出可攜式、標準化的 SBOM 解決這兩個問題，精確記錄以下資訊：

- **套件統一資源定位符（Package URL，簡稱 `PURL`）**：一種跨生態系的標準化 URI 識別格式（例如 `pkg:golang/github.com/gin-gonic/gin@v1.10.0`），確保套件名稱與版本毫無歧義。
- **通用平台列舉（Common Platform Enumeration，簡稱 `CPE`）**：美國國家漏洞資料庫（National Vulnerability Database，簡稱 `NVD`）用來將軟體套件對應至已知 CVE 的結構化命名格式（`cpe:2.3:a:...`）。
- **檔案雜湊、授權條款與相依關係**：包含 `SHA-256` 密碼學雜湊值、**系統套件資料交換標準（System Package Data Exchange，簡稱 `SPDX`）**授權條款運算式，以及連結清單檔與遞移相依（Transitive Dependencies）的有向關係圖。

---

## 2. Syft 內部管線全解析：來源、Stereoscope、Cataloger 與編碼器

理解 Syft 如何處理輸入產物，就能明白它為何能兼顧極高掃描速度與高召回率，也能掌握 `--scope`、`--enrich` 與 `--platform` 等參數如何影響最終輸出。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig01-syft-pipeline-architecture.svg" alt="Syft 內部管線架構圖，展示掃描來源進入 Stereoscope 與 FileResolver、並行 OS 與語言 Cataloger、關係合成以及 CycloneDX/SPDX/Syft-JSON 編碼器" width="960" height="520" loading="lazy" /><figcaption>FIG 02 // Syft 四階段核心管線：來源擷取（Sources）、Stereoscope 與 FileResolver 檔案系統抽象層、並行 Catalogers、關係合成與多格式編碼器（Encoders）。</figcaption></figure>

### 第一階段：掃描目標與來源協議（Scan Targets & Sources）

Syft 透過明確的 URI 前綴協議指定掃描來源，讓工程師能精準控制目標是本地容器引擎、遠端倉庫還是磁碟封存檔：

| 協議前綴 | 目標類型 | 常見實務場景 |
|---|---|---|
| `docker:` / `podman:` / `containerd:` | 本地容器守護進程（Daemon Socket） | 在 `push` 前掃描本地剛建置完成的映像檔 |
| `containers-storage:` | Podman / Buildah 本地儲存區 | CI Runner 中的無根（Rootless）容器建置 |
| `registry:` | 遠端 OCI / Docker 映像檔倉庫 | 不拉取至本地 Daemon 直接稽核生產映像檔 |
| `docker-archive:` / `oci-archive:` | 封存壓縮檔（`.tar`） | 氣隙（Air-gapped）離線環境與 `docker save` 產物 |
| `oci-dir:` | 解壓後的 OCI 映像檔目錄架構 | 檢查 `skopeo` 或 BuildKit 輸出的 OCI 目錄 |
| `singularity:` | **Singularity 映像檔格式（`SIF`）** | 高效能運算（`HPC`）叢集工作負載 |
| `oci-model-registry:` | 以 OCI 封裝的 AI/ML 模型產物 | 連同容器映像檔一併盤點模型權重 |
| `dir:` / `file:` | 本地資料夾或單一二進位檔/封存檔 | 原始碼儲存庫、rootfs 目錄、`.whl`/`.jar`/`.deb` |

針對多架構（Multi-arch）遠端映像檔，請務必加上 `--platform`（例如 `--platform linux/arm64`），強制指定解析特定架構的 Manifest 摘要，避免預設採用執行機器的 CPU 架構。

### 第二階段：`stereoscope` 與 `FileResolver`

當掃描目標為容器映像檔時，Syft 將圖層解壓與檔案系統重建委派給 **`stereoscope`**（在 Syft `v1.58.0` 中為 `v0.4.3`）——這是 Anchore 專為解析 OCI 與 Docker 映像檔 Tarball 打造的 Go 函式庫。`stereoscope` 會在記憶體與暫存索引中建立虛擬檔案系統樹，完全不需要啟動容器或掛載核心檔案系統，因此絕不會執行任何不可信的 Entrypoint。

在遍歷檔案系統時，`FileResolver` 會主動略過 `/proc`、`/sys`（`sysfs`）與 `/dev`（`devfs`）等虛擬核心掛載點。這項設計能避免在掃描執行中的主機根目錄（`syft scan dir:/`）時發生無限遞迴、權限錯誤或無謂的 I/O 耗損。

### 第三階段：並行目錄器（Parallel Catalogers）

**Cataloger（目錄器）** 是負責辨識特定生態系套件中繼資料或二進位標頭的專屬解析器。Syft 會針對 `FileResolver` 建立的索引並行執行所有啟用的 Cataloger：

- **作業系統套件資料庫：** **Alpine 套件管理器（`APK`）**（`/lib/apk/db/installed`）、**Debian 套件管理系統（`DPKG`）**（`/var/lib/dpkg/status`）、**RPM 套件管理器（`RPM`）**（支援 SQLite、BerkeleyDB 與 NDB 資料庫）、**Arch Linux 套件管理器（Arch Linux Package Manager，簡稱 `ALPM`）**、**Gentoo（`Portage`）**、**Nix**、**Snap**、**Homebrew**，以及 **Linux Kernel** 核心映像檔與模組。
- **程式語言與建置生態系：**
  - **Go：** `go.mod`、`go.sum`，以及編譯後 Go 二進位檔內嵌的建置資訊（`runtime/debug.BuildInfo`）。
  - **JavaScript / TypeScript：** `package-lock.json`、`yarn.lock`、`pnpm-lock.yaml`、**Bun**（`bun.lock` / `bun.lockb`）與 **Deno**。
  - **Python：** `uv.lock`、**Poetry**（`poetry.lock`）、**PDM**（`pdm.lock`）、`Pipfile.lock`、`requirements.txt`、`.dist-info` 與 `.egg-info`。
  - **Rust：** `Cargo.lock` 以及透過 **`cargo-auditable`** 內嵌於編譯後二進位檔中的相依性中繼資料。
  - **JVM、.NET、PHP、Ruby 與其他生態：** Java/GraalVM（`.jar`、`.war`、`.ear`、`pom.xml`、Gradle）、`.NET`（`*.deps.json`、`packages.lock.json`）、PHP（`composer.lock`）、Ruby（`Gemfile.lock`、`.gemspec`）、C/C++（Conan）、Dart（`pubspec.lock`）、Elixir（`mix.lock`）、Erlang、Haskell（`stack.yaml.lock`）、Swift（`Package.resolved`）、R（`DESCRIPTION`）、Conda、Terraform（`.terraform.lock.hcl`）以及 GitHub Actions 工作流程。
  - **AI / ML 模型產物：** **`GGUF`** 量化模型檔與 **`safetensors`** 模型權重標頭。
- **二進位分類器（Binary Classifiers）：** 深度解析 Linux 的**可執行與可連結格式（Executable and Linkable Format，簡稱 `ELF`）**、Windows 的**可攜式執行檔（Portable Executable，簡稱 `PE`）**，以及 macOS 的 **Mach 物件檔（`Mach-O`）**，即使原始碼與鎖定檔已被移除，仍能辨識內嵌的執行環境、共享函式庫與靜態連結元件。

### 第四階段：關係合成與多格式編碼器（Relationships & Encoders）

盤點完成後，Syft 會建立產物之間的有向**關係（Relationships）**：
- `contains`：映像檔圖層或封存檔包含某個套件。
- `dependency-of`：套件 A 宣告相依於套件 B。
- `described-by`：套件是由特定的鎖定檔或清單檔所描述。
- `evident-by`：套件的存在由磁碟上的特定檔案提供佐證。
- `ownership-by-file-overlap`：當檔案路徑重疊時，將語言套件關聯至作業系統管理的檔案。

最後，**編碼器（Encoders）** 透過多個 `-o` 參數在單次掃描中同時輸出多種標準格式：
- **原生與人類可讀格式：** `syft-json`（無損保留所有細節的標準模型）、`syft-table`、`syft-text`、`purls`（每行一個 PURL）、`github-json`（相容 GitHub Dependency Submission API）與 `template`（自訂 Go 樣板）。
- **CycloneDX：** `cyclonedx-json`（支援 `1.2`–`1.7`）與 `cyclonedx-xml`（支援 `1.0`–`1.7`），完整支援元件層級與**漏洞可利用性交換（Vulnerability Exploitability eXchange，簡稱 `VEX`）**關聯。
- **SPDX（System Package Data Exchange）：** `spdx-json`（支援 `2.2`–`3.0`）與 `spdx-tag-value`（支援 `2.1`–`2.3`），廣泛應用於企業開源授權合規稽核。

---

## 3. Syft `v1.58.0` 重點更新（2026 年 12 月 16 日釋出）

Syft `v1.58.0` 帶來了開發者除錯體驗的升級與多項關鍵平台精準度修復：

1. **全新 `syft cataloger list` 介面（PR #5046）：** 過去工程師想確認某個套件為何沒有被掃描到，往往得翻找 Go 原始碼；現在只要執行 `syft cataloger list`，即可直接在 CLI 列出所有已註冊的 Cataloger、支援能力與預設啟用規則。
2. **映像檔解析引擎升級（`stereoscope v0.4.3`）：** 提升現代 OCI 映像檔佈局的圖層處理與封存檔解析穩定度。
3. **`arm64` Linux 核心目錄器修復（PR #5145）：** 修正 `linux/arm64` 映像檔上 Linux Kernel 版本與模組偵測不準確的問題，對 AWS Graviton 與 Apple Silicon CI Runner 至關重要。
4. **`go-module-file-cataloger` 排除規則修復（PR #5638）：** 修正排除模式（Exclusion Pattern）的處理邏輯，確保 `--exclude` 參數能穩定過濾掉特定路徑下的 Go 模組檔案。
5. **Swift `Package.resolved` 識別正規化修復（PR #5617）：** 修正 Swift 相依套件的名稱正規化邏輯，提升 iOS/macOS 建置產物的 PURL 準確度。
6. **Node.js macOS 共享函式庫偵測強化（PR #5584）：** 改善 macOS 環境下 Node.js 原生擴充模組與共享函式庫的辨識能力。

---

## 4. 圖層掃描範圍深度解析：`--scope squashed` vs. `all-layers` vs. `deep-squashed`

在容器 SBOM 管線中，選錯 `--scope` 是最常見的配置失誤。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig02-squashed-vs-all-layers.svg" alt="Syft 掃描範圍比較圖：squashed 僅檢視最終合併檔案系統，而 all-layers 保留包含已刪除檔案在內的歷史圖層" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // 容器圖層在不同 Syft 掃描範圍下的可見度：<code>squashed</code> 僅盤點最終合併後的檔案系統，而 <code>all-layers</code> 會保留中間圖層曾出現但後續被刪除的套件。</figcaption></figure>

- **`--scope squashed`（預設值）：** 合併所有 OCI 圖層（並套用標記刪除的 Whiteout 檔案），僅盤點**最終容器檔案系統**中實際存在的元件。這最適合用於執行期風險評估——例如 `curl` 在 Layer 2 安裝、又在 Layer 3 被 `apk del curl` 移除，那麼 `squashed` 會正確地將其排除。
- **`--scope all-layers`：** 獨立掃描每一個圖層，**包含後續已被刪除的檔案**。這適用於鑑識稽核、授權合規檢查（確認某個 GPL 授權套件是否曾進入建置歷史），或抓出未採用多階段建置（Multi-stage Build）而殘留在歷史圖層中的工具與機密檔案。
- **`--scope deep-squashed`：** 在 `squashed` 最終檔案系統檢視的基礎上，進一步深入展開映像檔內部的巢狀封存檔。

---

## 5. 必備 CLI 工作流程與生產級指令範例

以下為日常工程與 **CI/CD（持續整合／持續交付）**管線中最常使用的 Syft `v1.58.0` 指令組合：

```sh
# 1. 掃描多架構容器映像檔，並在單次執行中同時輸出多種 SBOM 格式
syft scan registry:ghcr.io/example/api:v2.4.0 \
  --platform linux/amd64 \
  -o syft-json=api.syft.json \
  -o cyclonedx-json=api.cdx.json \
  -o spdx-json=api.spdx.json

# 2. 啟用線上中繼資料豐富化（授權條款、上游雜湊）並掃描所有歷史圖層
syft scan docker:my-app:latest \
  --scope all-layers \
  --enrich all \
  -o cyclonedx-json=my-app-full.cdx.json

# 3. 檢視目前註冊與啟用的所有 Cataloger（v1.58.0 新增）
syft cataloger list

# 4. 將無損的 Syft JSON SBOM 直接轉換為 SPDX 2.3，無須重掃映像檔
syft convert api.syft.json -o spdx-json@2.3=api.spdx23.json

# 5. 產出經 Cosign 簽章的 in-toto DSSE 證明（Attestation）
syft attest --output cyclonedx-json registry:ghcr.io/example/api:v2.4.0

# 6. 登入私有映像檔倉庫並檢視目前生效的設定值
syft login ghcr.io -u "$REGISTRY_USER" --password-stdin <<< "$REGISTRY_TOKEN"
syft config

# 7. 使用 --exclude 與 -o <format>=<file> 語法掃描本地專案目錄
# 儲存為 SPDX JSON（廣泛採用的 SBOM 標準）
syft dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv -o spdx-json=sbom.spdx.json

# 儲存為 CycloneDX JSON（安全平台廣泛支援的格式）
syft dir:. -o cyclonedx-json=sbom.cdx.json

# 單次掃描多重輸出：在終端機印出表格的同時，將 SPDX JSON 寫入磁碟
syft dir:. -o table -o spdx-json=sbom.spdx.json
```

### 本地目錄掃描、`--exclude` 與多重輸出（`-o <format>=<file>`）

使用 `dir:.` 掃描本地原始碼儲存庫時，透過 `-o <format>=<file>` 語法即可直接將結果寫入指定檔案，且能在單次掃描中串接多個 `-o` 參數（例如 `-o table -o spdx-json=sbom.spdx.json` 會在終端機顯示人類可讀表格的同時，同步將機器可讀的 SPDX 檔案寫入磁碟）。搭配 `--exclude ./frontend/node_modules --exclude ./backend/.venv` 可略過龐大的相依套件目錄，讓 Syft 專注於鎖定檔與清單檔的盤點。

### 為什麼務必保留 `syft-json` 搭配 `syft convert`

建議在 CI 中永遠將 **`syft-json`** 作為封存的「單一真實來源（Source of Truth）」。不同於 CycloneDX 或 SPDX 各自有不同的欄位模型（版本轉換時偶有欄位對應損耗），`syft-json` 完整保留了每一個檔案路徑、圖層摘要、Cataloger 名稱與原始中繼資料。幾個月後若客戶要求提供 `cyclonedx-json@1.6` 或 `spdx-json@2.3`，只需在本地執行 `syft convert` 即可於毫秒內完成轉換，完全不必重新拉取原始映像檔。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/official-anchore-sbom-diagram.avif" alt="Anchore 官方 SBOM 工作流程圖，展示產物擷取、套件編目、標準化 SBOM 輸出與下游漏洞比對" width="1400" height="788" loading="lazy" /><figcaption>FIG 04 // Anchore 解耦式 SBOM 架構：由 Syft 一次性捕捉耐久的元件清單，支援後續持續性的安全與合規分析。來源：Anchore Open Source 官方文件。</figcaption></figure>

---

## 6. 簽章證明與解耦式漏洞掃描（`Cosign` + `in-toto` + `Grype`）

未經簽章的 JSON 檔案極易遭到竄改。為了滿足**軟體產物供應鏈等級（Supply-chain Levels for Software Artifacts，簡稱 `SLSA`）**的來源與完整性要求，Syft 原生整合了 **`in-toto`**（保護軟體供應鏈各階段的框架）、**簡易簽章信封（Dead Simple Signing Envelope，簡稱 `DSSE`）**，以及 **Sigstore `Cosign`**（支援無金鑰或金鑰式容器簽章工具）。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig03-sbom-attestation-grype-workflow.svg" alt="端到端 CI/CD 工作流程圖：Syft 生成 CycloneDX/SPDX SBOM，封裝為 Cosign 簽章的 in-toto DSSE 證明並推送至 OCI 倉庫，由 Grype 離線比對 SBOM 漏洞" width="960" height="500" loading="lazy" /><figcaption>FIG 05 // 生產級 DevSecOps 管線：<code>syft attest</code> 將 Cosign 簽章的 in-toto DSSE SBOM 證明（Attestation）綁定至 OCI 映像檔摘要，而 <code>grype sbom:</code> 則將 CVE 比對與映像檔掃描完全解耦。</figcaption></figure>

1. **建置與簽章證明（Attest）：** `syft attest` 會生成 SBOM，將其封裝進 `DSSE` 信封內的 `in-toto` 聲明（Statement），透過 `Cosign` 完成簽章，並直接附加至 OCI 倉庫中對應的映像檔摘要。
2. **使用 `Grype` 進行持續性漏洞比對：** 當每天夜間有新 CVE 公布時，安全管線不需要重新拉取並掃描 800 MB 的容器映像檔，只需將已保存的 SBOM 直接餵給 **Grype**：

```sh
# 直接針對已儲存的 SBOM 評估漏洞（無須重新拉取容器映像檔）
grype sbom:./api.syft.json --fail-on high

# 容器化目錄掃描：無須在主機安裝二進位執行檔
docker run --rm -v "${PWD}:/src:ro" anchore/grype:latest dir:/src --exclude ./frontend/node_modules --exclude ./backend/.venv --only-fixed
```

在這套容器化工作流程中：
- 將 `${PWD}:/src:ro`（唯讀掛載）搭配 `dir:/src`，即可直接執行 Anchore 官方容器映像檔，完全不必在主機或 CI Runner 上安裝任何二進位檔。
- `--exclude ./frontend/node_modules --exclude ./backend/.venv` 可略過雜訊較多或內含大量第三方套件的相依目錄，專注於掃描鎖定檔與清單檔（`syft` 也支援完全相同路徑與萬用字元語義的 `--exclude`，而 `grype` 在掃描 `dir:/src` 時底層正是內嵌 Syft 進行編目）。
- `--only-fixed` 會將 Grype 的漏洞輸出過濾為「上游已提供修復版本」的 CVE，大幅降低 CI/CD 管線中的警報疲勞。

如果你想在 Windows PowerShell 環境下直接透過 `anchore/syft:latest` 容器生成 SBOM 檔案而不需本機安裝，可採用以下兩種實用的掛載模式：

```powershell
# 方案 A：將 sbom.cdx.json 直接寫入專案根目錄（PowerShell）
docker run --rm -v "${PWD}:/src" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json=sbom.cdx.json

# 方案 B：維持程式碼庫唯讀（:ro），並將結果寫入 $env:TEMP（/out）避免誤提交
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json=/out/sbom.cdx.json
```

這與前述唯讀 `anchore/grype` 指令有兩項關鍵差異：
- **可寫入掛載（`-v "${PWD}:/src"`）：** 方案 A 移除了 `:ro`，因為 Syft 需要寫入權限才能將 `sbom.cdx.json` 輸出至工作區。
- **指定工作目錄（`-w /src`）：** 將容器的工作目錄設為 `/src`，讓 `dir:.` 與相對輸出路徑（`sbom.cdx.json`）能直接對應至專案根目錄。
- **隔離暫存輸出（`-v "$env:TEMP:/out"`）：** 方案 B 讓程式碼庫維持唯讀掛載（`:ro`），避免將生成的 SBOM 意外提交進版本控制，而是將檔案寫入 `$env:TEMP\sbom.cdx.json`（可用 `explorer $env:TEMP` 開啟；在 Linux/macOS 上則將 `$env:TEMP:/out` 替換為 `/tmp:/out`）。

### 更多零足跡暫態（`docker run --rm` + `:ro`）輸出變化型

你可以靈活組合唯讀（`:ro`）掛載、`/out` 暫存目錄、標準輸出（stdout）重導向與多重 `-o` 參數，在不汙染工作目錄的前提下完成各種跨平台盤點任務：

```powershell
# 1. 將 SPDX JSON 輸出至 $env:TEMP:/out（PowerShell，程式碼庫維持 :ro）
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o spdx-json=/out/sbom.spdx.json

# 2. 單次掃描多重輸出：終端機印出表格，同時將 SPDX 與 CycloneDX 寫入 /out
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o table -o spdx-json=/out/sbom.spdx.json -o cyclonedx-json=/out/sbom.cdx.json

# 4. 不掛載 /out，直接透過主機端 stdout 管線重導向（-o cyclonedx-json）
docker run --rm -v "${PWD}:/src:ro" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json | Out-File -Encoding utf8 "$env:TEMP\sbom.cdx.json"

# 5. 直接掃描遠端 OCI 映像檔並輸出至 /out（完全無須掛載原始碼）
docker run --rm -v "$env:TEMP:/out" anchore/syft:latest registry:alpine:3.21 -o cyclonedx-json=/out/alpine.cdx.json
```

```bash
# 3. Linux / macOS（bash/zsh）搭配 /tmp:/out（同時輸出 Syft JSON 與 PURL 清單）
docker run --rm -v "${PWD}:/src:ro" -v "/tmp:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o syft-json=/out/sbom.syft.json -o purls=/out/purls.txt
```

由於 `grype sbom:` 僅需下載輕量級漏洞資料庫，並針對已經提取好的 PURL 與 CPE 進行比對，整個產品線的夜間 CVE 重算能在數秒內完成，而非耗費數小時。

---

## 7. 架構比較與基準說明：Syft vs. Trivy vs. `cdxgen` vs. Tern

**基準測試揭露（Benchmark Disclosure）：** Anchore 官方並未發布一套常設的量化基準測試（Benchmark Suite），用以在標準化映像檔測試集上比較 Syft 與 Trivy、`cdxgen` 或 Tern 的執行速度與召回率。為避免引用未經核實的第三方數據，以下工程比較聚焦於決定掃描速度、記憶體佔用與離線可靠度的**可驗證架構差異**：

| 能力 / 面向 | Anchore Syft (`v1.58.0`) | Aqua Trivy | OWASP `cdxgen` | Tern |
|---|---|---|---|---|
| **核心設計哲學** | 專職 SBOM 生成器（`syft` -> `grype sbom:`） | 多合一掃描器（CVE + SBOM + IaC（基礎設施即程式碼）+ 機密） | CycloneDX 原生 BOM 生成器 | 容器圖層與 Dockerfile 檢查器 |
| **離線 SBOM 生成** | 完全不需下載任何漏洞資料庫 | 需搭配 DB 或明確指定 `--scanners` 離線旗標 | 鎖定檔可離線解析；豐富化為選配 | 本地映像檔與 Dockerfile 分析 |
| **記憶體與快取佔用** | 低；透過 `stereoscope` 串流解析並略過 `proc`/`sysfs`/`devfs` | 載入漏洞 DB 與 Rego/IaC 快取時佔用較高 | 基於 Node.js 執行環境；隨深層相依樹解析而增長 | 基於 Python 執行環境；大型多層映像檔負載較高 |
| **Windows / 大型二進位目錄** | 針對大型 Windows PE/DLL 目錄樹內建憑證驗證繞過優化 | 通用型 PE 二進位檢查 | 偏重程式語言清單檔與建置外掛 | 以 Linux 容器為主要核心 |
| **輸出格式支援** | `syft-json`、CycloneDX 1.2–1.7、SPDX 2.2–3.0、GitHub JSON、PURLs | CycloneDX、SPDX、Trivy JSON、SARIF | CycloneDX（主力）、有限支援 SPDX | SPDX、JSON、YAML |
| **簽章證明（Attestation）** | 內建 `syft attest`（`in-toto` + `DSSE` + `Cosign`） | `trivy image` 搭配 Cosign 整合 | 需透過外部 Cosign / BOM-Link 簽章 | 需搭配外部工具 |

### 為什麼架構解耦在實務上至關重要

在氣隙（Air-gapped）離線環境或無狀態的 CI Runner 中，多合一掃描器往往會因為無法下載數百 MB 的漏洞資料庫而卡住或失敗——即使你當下只是想列出已安裝的套件清單。Syft 嚴格的職責分離意味著 **SBOM 生成在掃描本地封存檔或目錄時具備零網路相依性**。此外，Syft `FileResolver` 的底層優化——包含主動略過虛擬檔案系統（`proc`、`sysfs`、`devfs`），以及在掃描龐大 Windows DLL 目錄時略過耗時的 Authenticode 憑證鏈驗證——讓掃描延遲在 Linux 容器與 Windows 工作負載上都能維持高度可預測性。

---

## 8. 常見陷阱與最佳實踐

1. **忽略多階段與單階段映像檔的 `--scope` 差異：** 執行期 CVE 情資比對請維持預設 `squashed`；當稽核人員要求完整建置圖層溯源時，再切換為 `all-layers`。
2. **掃描後隨手丟棄 `syft-json`：** 務必將 `syft-json` 與 `cyclonedx-json` 或 `spdx-json` 一併封存，未來才能隨時透過 `syft convert` 無損轉換格式而無須重掃映像檔。
3. **在 Apple Silicon（`arm64`）筆電上忘記指定 `--platform`：** 在 M 系列 Mac 上掃描多架構 `registry:` 映像檔時，預設會解析 `linux/arm64`，可能與 `linux/amd64` 生產叢集不符。在 CI 中請務必明確固定 `--platform`。
4. **誤以為 SBOM 能取代 VEX：** Syft 告訴你「*系統裡有什麼元件*」。請將 CycloneDX SBOM 搭配 **CycloneDX VEX** 或 Grype 的 VEX/忽略規則，才能有效過濾不可利用的誤報警報。

<p class="mfig-source-note"><strong>權威參考連結彙整：</strong> <a href="https://github.com/anchore/syft" target="_blank" rel="noopener noreferrer">anchore/syft (GitHub)</a> · <a href="https://github.com/anchore/syft/releases/tag/v1.58.0" target="_blank" rel="noopener noreferrer">Syft v1.58.0 Release</a> · <a href="https://oss.anchore.com/docs/" target="_blank" rel="noopener noreferrer">Anchore OSS Docs</a> · <a href="https://oss.anchore.com/docs/guides/sbom/getting-started/" target="_blank" rel="noopener noreferrer">Getting Started</a> · <a href="https://oss.anchore.com/docs/guides/sbom/scan-targets/" target="_blank" rel="noopener noreferrer">Scan Targets</a> · <a href="https://oss.anchore.com/docs/guides/sbom/formats/" target="_blank" rel="noopener noreferrer">Output Formats</a> · <a href="https://oss.anchore.com/docs/guides/sbom/conversion/" target="_blank" rel="noopener noreferrer">Format Conversion</a> · <a href="https://oss.anchore.com/docs/capabilities/all-packages/" target="_blank" rel="noopener noreferrer">Supported Packages</a> · <a href="https://oss.anchore.com/docs/reference/syft/cli/" target="_blank" rel="noopener noreferrer">CLI Reference</a> · <a href="https://anchore.com/opensource/" target="_blank" rel="noopener noreferrer">Anchore Open Source</a></p>
