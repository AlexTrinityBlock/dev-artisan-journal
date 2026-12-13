---
title: "GitHub Dependabot 深度解析：架構原理、dependabot.yml v2、冷卻期與自動化供應鏈防禦"
description: "深入解析 GitHub Dependabot 的三大核心支柱、dependabot-core 四階段沙盒管線與 Credentials Proxy 安全隔離、EPSS 自動分流規則、預設 3 天冷卻期（Cooldown）、分組與跨生態系更新，以及 GitHub Actions Runner 執行架構。"
pubDate: 2026-12-06T17:38:27+01:00
category: "Security"
tags: ["Dependabot", "GitHub", "Supply Chain Security", "Dependency Management", "DevSecOps", "GitHub Actions", "EPSS"]
keywords: ["GitHub Dependabot", "dependabot-core", "dependabot.yml v2", "EPSS 自動分診", "依賴冷卻期", "軟體供應鏈安全", "DevSecOps", "GitHub Actions", "應用程式安全", "資安架構師"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "GitHub Dependabot 文章封面，包含官方 Dependabot 標誌、30 個支援生態系、dependabot-core 四階段管線、3 天預設冷卻期與 EPSS 自動分流"
---

# GitHub Dependabot 深度解析：架構原理、dependabot.yml v2、冷卻期與自動化供應鏈防禦

現代軟體開發高度仰賴開源套件與基礎設施即程式碼（IaC）模組，單一微服務儲存庫背後往往牽動數百至上千層傳遞相依（Transitive Dependencies）。**GitHub Dependabot** 是直接內建於 GitHub 平台原生的自動化相依性安全與更新引擎，涵蓋從即時漏洞偵測、安全修補 PR 到常態版本維護的完整生命週期。然而，許多團隊僅將 Dependabot 視為「自動開 PR 升級套件的機器人」，忽略了其背後的 **`dependabot-core` 沙盒隔離架構**、**Credentials Proxy 憑證防護機制**、**預設 3 天冷卻期（Cooldown）**、**跨生態系分組（Multi-ecosystem Groups）**，以及結合 **EPSS（Exploit Prediction Scoring System）** 與可達性分析的降噪策略。本文將從底層架構到實戰設定完整拆解 Dependabot 的運作全貌。

<p class="mfig-source-note"><span class="mfig-source-label">官方第一手文件與原始碼</span> <a href="https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain">GitHub Docs: Secure Your Supply Chain</a> · <a href="https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference">dependabot.yml Options Reference</a> · <a href="https://github.com/dependabot/dependabot-core">dependabot/dependabot-core</a></p>

---

## 1. Dependabot 三大支柱：Alerts、Security Updates 與 Version Updates

GitHub 將 Dependabot 的能力劃分為三個互補且各司其職的核心模組，團隊可視風險承受度與治理需求分別啟用：

| 核心模組 | 觸發來源 | 主要目標 | 是否需要 `dependabot.yml` |
| :--- | :--- | :--- | :--- |
| **Dependabot Alerts** | 相依性圖表（Dependency Graph）比對 GitHub Advisory Database 與惡意套件情報 | 即時揭露已知漏洞（CVE / GHSA）與供應鏈惡意套件，並結合可達性與 EPSS 評估風險 | 不需要（於儲存庫設定或組織層級啟用） |
| **Dependabot Security Updates** | 偵測到存在漏洞的直接或傳遞相依套件 | 自動建立 PR，將套件升級至**可解析的最低非漏洞版本（Lowest Resolvable Non-Vulnerable Version）** | 不需要（僅需啟用相依性圖表與 Alerts） |
| **Dependabot Version Updates** | 依據 `.github/dependabot.yml` 設定的排程（`daily`、`weekly`、`monthly` 等） | 維持直接相依套件與鎖定檔（Lockfile）在最新穩定狀態，減少技術債累積 | **需要**（必須於儲存庫內建立設定檔） |

### 1.1 Dependabot Alerts：從相依性圖表到惡意套件偵測

**Dependabot Alerts** 的運算基礎是 GitHub 的 **相依性圖表（Dependency Graph）**。每當儲存庫推送程式碼變更，或 **GitHub Advisory Database** 新增一筆經過審核的安全性公告或惡意套件（Malware）紀錄時，GitHub 便會自動比對清單檔（Manifest，如 `package.json`、`pyproject.toml`、`go.mod`）與鎖定檔（Lockfile，如 `package-lock.json`、`Cargo.lock`）。

為了避免開發團隊淹沒在大量低風險警報中，Dependabot Alerts 整合了兩項關鍵風險脈絡：

1. **惡意套件警報（Malware Alerts）：** 除了傳統的功能性安全漏洞，GitHub Advisory Database 也持續收錄來自 npm、PyPI、RubyGems 等生態系的已知惡意軟體套件，第一時間阻斷投毒攻擊。
2. **可達性分析（Reachability Analysis）與 EPSS：** 系統會分析應用程式實際程式碼是否呼叫到受影響的函式路徑（支援特定語言的靜態呼叫圖分析），並同步顯示 **FIRST EPSS** 分數，區分「理論上存在版本區間內」與「真實世界極可能被利用」的漏洞。

<figure class="mfig"><img src="/images/dependabot/fig01-dependabot-tab-official.avif" alt="GitHub 儲存庫 Security 分頁中的 Dependabot Alerts 清單畫面，顯示漏洞嚴重度、受影響套件與狀態篩選" width="1400" height="788" loading="lazy" /><figcaption>圖 1：GitHub 儲存庫 Security 分頁中的 Dependabot 警報檢視介面，整合嚴重度分級、套件生態系與自動化處理狀態。（來源：<a href="https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain">GitHub Docs: Secure Your Supply Chain</a>）</figcaption></figure>

### 1.2 Dependabot Security Updates：精準的最小修復升級

啟用 **Dependabot Security Updates** 後，當某個警報對應的套件存在安全版本且版本相容性允許時，Dependabot 會自動開啟一個 Pull Request。與一般版本更新不同，Security Updates 的核心原則是**最小變更風險**——它不會盲目將套件升至最新的主版本（Major Version），而是計算依賴樹後，選擇**可解析的最低非漏洞版本**。若該漏洞位於傳遞相依中，Dependabot 也會優先嘗試在鎖定檔層級進行局部更新，或升級引入該相依的直接父套件。

### 1.3 Dependabot Version Updates：主動式版本治理

**Dependabot Version Updates** 則是由 `.github/dependabot.yml` 驅動的主動維護機制。透過定期檢查宣告檔中的版本範圍與鎖定檔，讓專案持續跟上上游小版本（Minor）與修補版本（Patch）更新。當專案平常就有穩定的測試覆蓋率搭配 Version Updates 時，真正遭遇緊急安全漏洞時所需的跨度與破壞性變更（Breaking Changes）便能大幅降低。

<figure class="mfig"><img src="/images/dependabot/fig02-alerts-reachability-official.avif" alt="GitHub Dependabot 警報詳情頁面的可達性分析與 EPSS 風險指標展示" width="1400" height="788" loading="lazy" /><figcaption>圖 2：Dependabot 警報詳情結合可達性分析（Reachability）與 EPSS 利用機率指標，協助團隊優先修補真正暴露於攻擊面的漏洞。（來源：<a href="https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain">GitHub Docs: Secure Your Supply Chain</a>）</figcaption></figure>

---

## 2. `dependabot-core` 底層架構：四階段管線與 Credentials Proxy

Dependabot 的核心邏輯開源於 [`dependabot/dependabot-core`](https://github.com/dependabot/dependabot-core)（主要以 Ruby 撰寫，並內建各生態系原生的 CLI 工具鏈）。每一次更新檢查或 PR 生成，都會嚴格執行以下四個階段的管線：

1. **`FileFetcher`：** 連線至目標儲存庫與分支，抓取對應生態系的宣告檔、鎖定檔以及相關組態檔（例如 `.npmrc`、`pip.conf`、`Gemfile`）。
2. **`FileParser`：** 解析抓取到的檔案內容，抽出所有直接與傳遞相依套件名稱、目前版本與版本約束條件（Version Constraints），並轉換為統一的內部 `Dependency` 物件模型。
3. **`UpdateChecker`：** 查詢公開或私有套件庫（Registry）以取得最新可用版本，並結合安全公告、冷卻期（Cooldown）與版本相容性規則，計算出目標版本與更新後的依賴樹。
4. **`FileUpdater`：** 依照計算結果改寫原始宣告檔與鎖定檔（例如重新產生 `package-lock.json`、`uv.lock` 或 `Cargo.lock`），輸出精確的檔案差異（Diff）以建立或更新 Pull Request。

### 為何必須在拋棄式隔離容器與 Credentials Proxy 中執行？

許多開發者會好奇：為何更新相依性不能只做單純的字串替換或 API 查詢，而必須啟動完整的容器環境？

原因在於**大量套件管理器的解析過程本身就具有執行任意程式碼（Arbitrary Code Execution）的風險**：

- 在 Python 生態系中，解析舊式 `setup.py` 或執行 `pip` 相依性解析時，往往需要實際執行檔案內的 Python 腳本。
- 在 Ruby 生態系中，`.gemspec` 本質上就是一段可執行的 Ruby 程式碼。
- 在 Node.js 生態系中，部分套件的安裝與鎖定檔解析過程可能觸發 `preinstall` / `postinstall` 生命週期腳本或原生編譯鉤子。

這意味著一旦儲存庫本身被植入惡意宣告檔，或上游套件庫遭到供應鏈投毒，負責計算更新的環境就可能遭遇程式碼執行攻擊。為此，GitHub 在執行 `dependabot-core` 時採用了雙重安全邊界：

1. **拋棄式隔離容器（Ephemeral Isolated Containers）：** 每次執行任務都在獨立的短暫容器中啟動，任務結束立即銷毀，不保留跨儲存庫狀態。
2. **Credentials Proxy（憑證代理架構）：** 當專案需要存取 GitHub Packages、JFrog Artifactory 或私有 npm/PyPI Registry 時，團隊設定的機密憑證（Secrets / Tokens）**永遠不會注入到執行 `dependabot-core` 的更新容器內**。更新容器只能透過一個受控的 **Credentials Proxy** 發出請求，由代理層在容器外部代為附加驗證標頭（Authorization Header）並轉發至對應的套件庫主機。即使更新容器內的某個相依解析腳本遭到惡意程式碼接管，攻擊者也無法讀取或竊取環境變數中的私有存取權杖。

<figure class="mfig"><img src="/images/dependabot/fig03-dependabot-core-arch-official.avif" alt="dependabot-core 官方架構圖，顯示更新容器透過 Credentials Proxy 安全存取私有套件庫而憑證不進入容器" width="1400" height="788" loading="lazy" /><figcaption>圖 3：Dependabot 安全隔離架構示意。敏感的私有套件庫憑證留存於外部 Credentials Proxy，與執行原生套件解析工具的隔離更新容器完全分離。（來源：<a href="https://github.com/dependabot/dependabot-core">dependabot/dependabot-core</a>）</figcaption></figure>

<figure class="mfig"><img src="/images/dependabot/fig04-three-pillars-and-pipeline.svg" alt="Dependabot 三大支柱與 dependabot-core 四階段管線架構圖：FileFetcher、FileParser、UpdateChecker、FileUpdater 與 Credentials Proxy" width="960" height="440" loading="lazy" /><figcaption>圖 4：Dependabot 三大功能支柱（Alerts、Security Updates、Version Updates）與 <code>dependabot-core</code> 四階段管線（<code>FileFetcher</code> → <code>FileParser</code> → <code>UpdateChecker</code> → <code>FileUpdater</code>）及 Credentials Proxy 隔離邊界完整對照圖。</figcaption></figure>

---

## 3. 支援生態系與 GitHub Actions Runner 執行機制

截至目前，Dependabot 支援 **34 個套件管理工具項目**，對應至 `dependabot.yml` 中 **30 個獨立的 `package-ecosystem` 設定值**（因為部分工具共用生態系識別符，例如 `npm` 同時涵蓋 npm、yarn 與 pnpm；`pip` 同時涵蓋 pip、pipenv 與 pip-compile）。

### 3.1 常見與新興生態系一覽

| 語言／領域 | `package-ecosystem` 設定值 | 涵蓋工具與檔案範例 |
| :--- | :--- | :--- |
| **JavaScript / TypeScript** | `npm`、`bun` | `package.json`、`package-lock.json`、`yarn.lock`、`pnpm-lock.yaml`、`bun.lock` / `bun.lockb` |
| **Python** | `pip`、`poetry`、`uv` | `requirements.txt`、`Pipfile`、`pyproject.toml`、`poetry.lock`、`uv.lock` |
| **系統與後端語言** | `cargo`、`gomod`、`maven`、`gradle`、`nuget`、`composer`、`bundler`、`mix`、`pub`、`swift` | `Cargo.toml`、`go.mod`、`pom.xml`、`build.gradle`、`*.csproj`、`Gemfile`、`Package.swift` |
| **容器與 IaC** | `docker`、`docker-compose`、`terraform`、`opentofu`、`helm`、`devcontainers`、`nix` | `Dockerfile`、`compose.yaml`、`*.tf`、`Chart.yaml`、`devcontainer.json`、`flake.nix` |
| **CI/CD 與套件生態** | `github-actions`、`vcpkg`、`julia`、`elm`、`conda`、`rust-toolchain` 等 | `.github/workflows/*.yml`、`vcpkg.json`、`Project.toml`、`environment.yml` |

### 3.2 GitHub Actions Runner 執行架構與計費規則

現在的 Dependabot 更新任務是建構在 **GitHub Actions Runner** 基礎設施之上，透過一個名為 **`dynamic/dependabot/dependabot-updates`** 的動態工作流程（Dynamic Workflow）執行。

這裡有一個關鍵的安全與維運設計：**即使團隊在儲存庫層級停用了一般的 GitHub Actions 工作流程，Dependabot 依然可以透過 `dynamic/dependabot/dependabot-updates` 執行安全更新**，確保企業在限制 CI 自動化的同時不會失去自動安全修補能力。

在 Runner 選擇與計費上，三種部署模式各有明確邊界：

| Runner 類型 | 適用場景與權限需求 | 計費與網路邊界 |
| :--- | :--- | :--- |
| **標準 GitHub-hosted Runners** | 絕大多數公開與私有儲存庫的預設選擇 | **完全免費且不計入 GitHub Actions 分鐘數額度**（無論公開或私有儲存庫皆然） |
| **GitHub-hosted Larger Runners** | 大型 Monorepo 或需要高記憶體解析龐大依賴樹（如大型 Rust / Java 專案） | 依 Larger Runner 標準費率計費；可搭配靜態 IP 或 Azure VNet 私人網路連線至內部套件庫 |
| **Self-hosted Runners** | 必須存取純內網私有 Registry（且無法透過 VNet 串接）的企業環境 | 僅支援 **Linux x64** 架構且 Runner 主機必須安裝並啟用 **Docker**；基於安全考量，**公開儲存庫停用** Dependabot on self-hosted runners |

---

## 4. 實戰級 `dependabot.yml` v2 設定指南

在真實專案中，若只寫一個陽春的 `dependabot.yml`，往往會在週一早上收到幾十個獨立的 PR，反而造成團隊審核疲勞並耗盡 CI 資源。透過 **v2 設定檔** 的進階選項——包含 `directories` 萬用字元、`cooldown` 冷卻期、`groups` 分組與 `multi-ecosystem-groups` 跨生態系群組——可以將每週更新收斂成少數高品質的聚合 PR。

以下是一個涵蓋多語言 Monorepo、IaC 與跨生態系合併的實戰範本：

```yaml
version: 2

# 跨生態系分組：將 Dockerfile、Terraform 與 Python 的定期更新合併為單一 PR
multi-ecosystem-groups:
  core-platform-sync:
    schedule:
      interval: "weekly"
      day: "monday"
      time: "08:00"
      timezone: "Asia/Taipei"

updates:
  # 1. 多目錄 Monorepo Python 服務（使用 uv）
  - package-ecosystem: "uv"
    directories:
      - "/services/*"
      - "/packages/shared-*"
    multi-ecosystem-group: "core-platform-sync"
    # 版本更新冷卻期：預設即為 3 天，此處顯式延長至 7 天以過濾剛發布的遭駭套件
    cooldown:
      default-days: 7
      semver-major-days: 14
      semver-minor-days: 7
      semver-patch-days: 3
      exclude:
        - "pydantic"
    groups:
      python-dev-tools:
        dependency-type: "development"
        update-types:
          - "minor"
          - "patch"

  # 2. 前端服務（npm / pnpm / yarn 皆使用 npm 生態系）
  - package-ecosystem: "npm"
    directory: "/apps/web"
    schedule:
      interval: "weekly"
      day: "monday"
      time: "08:00"
      timezone: "Asia/Taipei"
    cooldown:
      default-days: 5
    groups:
      prod-minor-patch:
        applies-to: "version-updates"
        dependency-type: "production"
        update-types:
          - "minor"
          - "patch"
      security-batch:
        applies-to: "security-updates"
        patterns:
          - "*"

  # 3. 容器映像與基礎設施（納入跨生態系群組）
  - package-ecosystem: "docker"
    directories:
      - "/services/*"
      - "/infra/docker"
    multi-ecosystem-group: "core-platform-sync"

  - package-ecosystem: "terraform"
    directory: "/infra/terraform"
    multi-ecosystem-group: "core-platform-sync"

  # 4. GitHub Actions 工作流程安全維護
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
      day: "monday"
    groups:
      actions-all:
        patterns:
          - "*"
```

### 關鍵機制深度解析

#### 1. `cooldown`（冷卻期）與預設 3 天防護
近年的開源供應鏈攻擊（例如維護者帳號遭釣魚盜用後立即發布含惡意程式的新版號）往往在發布後的數小時至 48 小時內被社群發現並下架。為了抵禦這類「剛發布的遭駭套件」攻擊：

- **預設 3 天冷卻期：** GitHub 現已對所有生態系的 **Version Updates（版本更新）** 套用 **預設 3 天冷卻期**——即使你在 `dependabot.yml` 中完全沒有撰寫 `cooldown` 區塊，Dependabot 也會等待新版本發布滿 3 天後才為一般版本更新開啟 PR。
- **細粒度控制：** 你可透過 `default-days`、`semver-major-days`、`semver-minor-days` 與 `semver-patch-days` 依版本跨度設定不同觀察期，並用 `exclude` 排除高度信任的內部套件，或用 `include` 針對特定高風險套件加長冷卻時間。
- **安全更新不受冷卻期限制：** 若某個新版本是為了解決已知 CVE 的 **Dependabot Security Update**，它會**完全繞過冷卻期限制**立即發送修補 PR，確保防禦速度不受延遲。

#### 2. `groups` 與 `multi-ecosystem-groups`
- **單一生態系分組（`groups`）：** 可依照 `dependency-type`（`production` 或 `development`）、`applies-to`（`version-updates` 或 `security-updates`）、`update-types`（`major`、`minor`、`patch`）與套件名稱萬用字元 `patterns` 將更新打包成單一 PR。
- **跨生態系群組（`multi-ecosystem-groups`）：** 過去 `docker`、`terraform` 與應用程式套件必須分開產生 PR，容易在需要同步升級底層 Runtime（例如同時更新 Dockerfile 中的 Python 基底映像、`uv.lock` 與 Terraform 模組）時各自觸發獨立的 CI 測試。透過在頂層定義 `multi-ecosystem-groups` 並於各 `updates` 項目引用 `multi-ecosystem-group`，Dependabot 會將跨生態系的更新整合進**同一個 Pull Request**，大幅降低整合測試與合併衝突成本。

#### 3. `directories` 萬用字元
在 Monorepo 架構下，團隊不再需要手寫數十段重複的 `directory` 區塊，只需使用 `directories` 搭配 glob 模式（如 `"/services/*"`），即可自動納管所有符合路徑結構的子專案。

<figure class="mfig"><img src="/images/dependabot/fig05-cooldown-and-grouping-timeline.svg" alt="Dependabot 冷卻期 Cooldown 時間軸與跨生態系分組 Multi-ecosystem Groups 運作流程圖" width="960" height="440" loading="lazy" /><figcaption>圖 5：Dependabot 冷卻期（預設 3 天版本觀察期 vs. 安全更新即時繞過）與跨生態系群組（<code>multi-ecosystem-groups</code>）合併為單一 PR 的運作時序對照。</figcaption></figure>

---

## 5. 降噪策略：EPSS 與 Auto-Triage 自動分流規則

當企業管理數十至數百個儲存庫時，單靠手動審核每一筆 Dependabot Alert 幾乎是不可能的任務。GitHub 提供兩層自動化降噪機制，將資安與工程團隊的注意力集中在真正具備可利用性的風險上：

1. **FIRST EPSS（Exploit Prediction Scoring System）與可達性篩選：**
   傳統 CVSS 分數僅反映漏洞的理論嚴重程度，卻無法說明攻擊者在真實世界是否已開始利用該漏洞。Dependabot Alerts 直接內嵌 **EPSS 機率百分比**（預測未來 30 天內在野遭利用的可能性）以及程式呼叫路徑的 **可達性分析（Reachability）** 標籤。在組織層級的安全儀表板中，團隊可以直接篩選出「高 EPSS + 可達（Reachable）」的關鍵警報優先處置。

2. **預設與自訂自動分流規則（Auto-Triage Rules）：**
   GitHub 提供 **預設自動分流規則（GitHub Preset Rules）** 與 **自訂自動分流規則（Custom Auto-Triage Rules）**：
   - **預設規則：** 例如自動關閉或忽略僅影響 `development`（開發／測試階段）相依性且風險評估為低影響的特定警報，避免測試框架或建置工具的非執行期漏洞干擾正式環境交付。
   - **自訂規則：** 企業與組織管理員可依據套件生態系、相依性範圍（`development` vs. `runtime`）、CVE／GHSA 清單、嚴重度與 EPSS 門檻建立規則，自動執行 **Dismiss（忽略並附帶理由）**、**Snooze（暫緩）** 或 **觸發特定安全更新**，讓大型組織的脆弱性治理維持高訊噪比。

---

## 結語

將 **Dependabot** 視為完整的供應鏈防禦系統，而不僅是版本更新機器人，關鍵在於善用它的四層防護縱深：以 **相依性圖表 + EPSS + 可達性分析** 精準識別真實風險；仰賴 **`dependabot-core` 拋棄式容器與 Credentials Proxy** 確保自動化解析過程不會反過來成為憑證外洩破口；透過 **`dependabot.yml` v2 的預設 3 天冷卻期、分組與 `multi-ecosystem-groups`** 同時兼顧防毒與 CI 效率；最後再藉由 **Auto-Triage 自動分流規則** 徹底消除無效雜訊。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源彙整</span> <a href="https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain">GitHub Docs: Secure Your Supply Chain</a> · <a href="https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference">dependabot.yml Options Reference</a> · <a href="https://github.com/dependabot/dependabot-core">dependabot/dependabot-core</a> · <a href="https://docs.github.com/en/code-security/dependabot/dependabot-alerts/about-dependabot-alerts">About Dependabot Alerts</a> · <a href="https://docs.github.com/en/code-security/dependabot/dependabot-security-updates/about-dependabot-security-updates">About Dependabot Security Updates</a> · <a href="https://docs.github.com/en/code-security/dependabot/working-with-dependabot/about-dependabot-on-github-actions-runners">About Dependabot on GitHub Actions Runners</a> · <a href="https://docs.github.com/en/code-security/dependabot/dependabot-alerts/about-dependabot-auto-triage-rules">About Dependabot Auto-Triage Rules</a></p>
