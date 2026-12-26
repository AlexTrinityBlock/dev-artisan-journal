---
title: "ls-lint 完整實戰指南：毫秒級守住專案目錄與檔名命名規範"
description: "深入解析 ls-lint v2.3.2（MIT、Go）：8 大現行內建規則、v2.3.0 移除 pointcase 的重要變更、.ls-lint.yml 語法、CLI 參數與結束代碼、CI/CD 及 Monorepo 實務範例。"
pubDate: 2026-12-26T14:00:00+01:00
category: "Engineering"
tags: ["ls-lint", "Go", "Linter", "Monorepo", "CI-CD", "Developer Experience", "YAML", "Filesystem"]
keywords: ["ls-lint 教學", "ls-lint v2.3.2", "目錄命名規範", "檔名檢查工具", "ls-lint.yml 設定", "pointcase 移除 v2.3.0", "kebab-case 檢查", "snake_case 檢查", "exists 規則", "regex 目錄代入", "lint-staged ls-lint", "GitHub Actions ls-lint", "Monorepo 命名規範", "Go 檔案系統 Linter", "萬用副檔名", "子副檔名規則"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "ls-lint v2.3.2 專題封面，結合 Studio Ajot 官方標誌、Go 檔案系統檢查特色與命名規則重點"
---

# ls-lint 完整實戰指南：毫秒級守住專案目錄與檔名命名規範

任何持續成長的程式碼庫，最後都會出現同一種「安靜的漂移」：一位工程師建立 `UserProfile.tsx`，另一位新增 `user-settings.tsx`，第三位又在同一資料夾放進 `account_helper.ts`。這些不一致往往要等到 Code Review 才會被發現，甚至從未被攔下來。**`ls-lint`** 用單一、零執行期相依的 Go 靜態執行檔解決這個問題，在毫秒內檢查整個專案的目錄與檔名規範。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://ls-lint.org/" target="_blank" rel="noopener noreferrer">ls-lint Official Website</a> · <a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint (GitHub)</a> · <a href="https://github.com/loeffel-io/ls-lint/releases/tag/v2.3.2" target="_blank" rel="noopener noreferrer">v2.3.2 Release Notes</a></p>

<figure class="mfig">
  <img src="/images/ls-lint-guide/official-ls-lint-logo.avif" alt="由 Studio Ajot 設計的 ls-lint 官方標誌橫幅" width="960" height="260" loading="lazy" />
  <figcaption>圖 1 — <code>ls-lint</code> 官方視覺標誌（設計：<a href="https://www.studio-ajot.de/" target="_blank" rel="noopener noreferrer">Studio Ajot</a>）。來源：<a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint</a>。</figcaption>
</figure>

---

## 1. 核心術語與縮寫速查

在深入規則語法之前，先用白話整理本文會用到的關鍵術語與縮寫：

| 術語 / 縮寫 | 白話說明 |
| :--- | :--- |
| **Linter（靜態檢查工具）** | 依據既定規則自動檢查程式碼或專案結構的工具。不同於 ESLint 或 Ruff，`ls-lint` 檢查的是**目錄名稱、檔名與檔案數量**，而非檔案內容。 |
| **命名慣例（Naming Conventions）** | 常見的大小寫與分隔風格，包含 `kebab-case`、`snake_case`、`SCREAMING_SNAKE_CASE`、`camelCase`、`PascalCase` 與 `lowercase`。 |
| **子副檔名（Sub-extensions）** | 由多段組成的副檔名，例如 `.d.ts`、`.spec.ts`、`.mock.ts`、`.umd.js`。`ls-lint` 會將它們與一般的 `.ts` / `.js` 分開比對。 |
| **萬用副檔名（Wildcard Extensions）** | 使用 `*` 的副檔名選擇器（如 `.*`、`.*.js`、`.*.*.go`，於 `v2.3.0` 新增），無須逐一列舉即可套用至所有未明確指定的副檔名。 |
| **Glob Pattern（萬用字元路徑模式）** | 用來比對路徑的簡潔語法：`*` 比對單層路徑片段、`**` 跨越多層目錄遞迴比對、`{a,b}` 代表替代選項。 |
| **Regex（Regular Expression，正規表示式）** | 形式化的字串比對語法。在 `ls-lint` 中，`regex:<pattern>` 會以 `^<pattern>$` 比對不含副檔名的檔名或目錄名稱。 |
| **否定語法（Negation `!`）** | 在正規表示式前加上 `!`（例如 `regex:![0-9]+`），代表「符合此模式的名稱反而判定違規」。 |
| **目錄代入（Directory Substitution `${0}`）** | 在 `regex:` 中引用上層目錄名稱的佔位符：`${0}` 為父目錄名稱、`${1}` 為祖父目錄名稱，適合檢查同名元件與測試檔。 |
| **YAML（YAML Ain't Markup Language）** | 透過縮排表達結構的設定檔格式；`ls-lint` 預設讀取 `.ls-lint.yml` 或 `.ls-lint.yaml`。 |
| **CLI（Command-Line Interface，命令列介面）** | 在終端機執行 `ls-lint` 時傳入的參數（如 `--config`、`--workdir`、`--warn`、`--error-output-format json`）。 |
| **結束代碼（Exit Code）** | 程式結束時回傳給 Shell 或 CI 執行器的整數狀態：`0` 代表通過，`1` 代表有違規，非零致命錯誤則代表設定檔或讀寫失敗。 |
| **CI/CD（持續整合／持續交付）** | 在每次 Pull Request 或推送時自動執行 `ls-lint` 的流程（例如 GitHub Actions），防止違規名稱合併進主幹。 |
| **Pre-commit Hook（提交前鉤子）** | 在本機執行 `git commit` 前觸發的檢查腳本（常搭配 Husky 與 `lint-staged`）。 |
| **Monorepo（單體多套件倉庫）** | 將多個套件、服務或應用程式放在同一個 Git 倉庫的架構；缺乏自動化規則時最容易出現命名風格分歧。 |
| **靜態執行檔（Static Binary）** | 自行包含執行所需的編譯檔，無須預先安裝 Node.js、Python 或其他執行環境即可直接執行。 |
| **MIT License（MIT 授權條款）** | 寬鬆的開源授權條款，允許商業使用、修改與散佈，只需保留著作權與授權聲明，無強制傳染性開源義務。 |

---

## 2. 專案現況與核心定位

`ls-lint` 由柏林工程師 **Lucas Löffel（`loeffel-io`）** 於 2020 年 2 月創立，設計哲學是「簡單、極速、零依賴」。截至 **2026 年 12 月 26 日**，官方數據如下：

| 指標 / 屬性 | 已查證資訊 |
| :--- | :--- |
| **最新版本** | **`v2.3.2`**（發布於 **2026 年 10 月 17 日**） |
| **授權條款** | **MIT License**（`Copyright © 2020 - 2026 Lucas Löffel`） |
| **開發語言與模組** | **Go**（`module github.com/loeffel-io/ls-lint/v2`，`master/go.mod` 指定 `go 1.27.2`） |
| **直接相依套件** | **僅 3 個直接相依：** `doublestar/v4`（`v4.10.2`）、`go.yaml.in/yaml/v3`（`v3.0.5`）、`golang.org/x/sync`（`v0.24.0`） |
| **建置系統** | **Bazel**（Google 開源建置系統；`//cmd/ls_lint:ls-lint`）+ GitHub Actions CI |
| **GitHub 數據** | **2,445 Stars**、**48 Forks**、**55 Open Issues**（2026-12-26） |
| **npm 下載量** | 官方 README 徽章顯示累積 **`20M+`** 下載 *(註：`ls-lint.org` 首頁徽章仍顯示 `16M+`)* |
| **Unicode 支援** | 完整支援 Unicode 檔名與目錄名稱 |
| **標誌設計** | Studio Ajot |

不同於僅能檢查 JS/TS 的 ESLint 外掛，`ls-lint` 只需要一份 `.ls-lint.yml`，就能同時規範 Go、Rust、Python、Markdown、YAML、圖片與 Bazel 檔案。

<figure class="mfig">
  <img src="/images/ls-lint-guide/official-terminal-demo.avif" alt="ls-lint 官方 README 終端機示範畫面，呈現目錄與檔名違規偵測結果" width="1200" height="317" loading="lazy" />
  <figcaption>圖 2 — <code>ls-lint</code> 官方 README 終端機示範畫面，展示規則檢查與違規回報輸出。來源：<a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint</a>。</figcaption>
</figure>

---

## 3. 安裝方式總覽

可依本機開發環境或 CI Runner 選擇最適合的安裝管道：

| 安裝方式 | 指令 / 設定 | 說明 |
| :--- | :--- | :--- |
| **預編譯靜態執行檔（cURL）** | `curl -sL -o ls-lint https://github.com/loeffel-io/ls-lint/releases/download/v2.3.2/ls-lint-linux-amd64 && chmod +x ls-lint && ./ls-lint` | 支援 Linux（`amd64`、`arm64`、`s390x`、`ppc64le`）、macOS（`amd64`、`arm64`）與 Windows（`ls-lint-windows-amd64.exe`），Release 附帶 `checksums.txt`。 |
| **Bun（本機／免安裝）** | `bun add -d @ls-lint/ls-lint@v2.3.2` 或 `bunx @ls-lint/ls-lint@v2.3.2` | 適合使用 Bun 的前端與全端專案。 |
| **npm / npx** | `npm install -D @ls-lint/ls-lint@v2.3.2` 或 `npx @ls-lint/ls-lint@v2.3.2` | 跨平台套件包裝，也可用 `npm install -g` 全域安裝。 |
| **Homebrew** | `brew install ls-lint` | 支援 macOS 與 Linux（僅追蹤穩定版）。 |
| **GitHub Actions** | `uses: ls-lint/action@v2` | 官方維護的 Action（`ls-lint/action`）。 |
| **Docker** | `docker run --rm -v /path/to/project:/data lslintorg/ls-lint:1.11.2` | 基於 Google Distroless。**注意：**官方 v2.3 文件明確指出 `v2.x` Docker 映像仍受上游問題阻擋，目前維持在 `1.11.2`；若需 `v2.3.2`，建議改用靜態執行檔或 GitHub Action。 |
| **Bazel / 原始碼編譯** | `bazel build //cmd/ls_lint:ls-lint` | 可於 macOS（`arm64`）、Linux（`amd64`）、Windows（`amd64`）直接建置。 |

---

## 4. `v2.3.2` 內建規則與重要破壞性變更

> **版本正確性提醒（`v2.3.0` 與 `v2.0.0`）：**
> - **`pointcase` / `point.case` 已於 `v2.3.0`（2024 年 7 月）正式移除。** 許多舊文章與 `v2.0–v2.2` 教學仍會提到這條規則，但它在 `v2.3.x` 已不存在。若需要點號分隔的檔名檢查，請改用 `regex:` 或子副檔名規則。
> - **自 `v2.0.0` 起，OR 運算子 `|` 前後必須加上空白。** 例如 `camelCase | PascalCase`。這讓 `regex:` 內部的裸 `|` 可以正常作為正規表示式的「或」選項使用（例如 `regex:(Schema|Resolver)(_test)?`）。

`ls-lint v2.3.2` 目前共有 **8 條現行內建規則**：

<figure class="mfig">
  <img src="/images/ls-lint-guide/fig01-naming-conventions.zh-hant.svg" alt="ls-lint v2.3.2 八大現行內建規則與 v2.3.0 移除 pointcase 說明圖" width="600" height="972" loading="lazy" />
  <figcaption>圖 3 — <code>ls-lint v2.3.2</code> 全部 8 條現行內建規則（6 條命名規則、<code>regex</code> 與 <code>exists</code>），並標註 <code>v2.3.0</code> 移除 <code>pointcase</code> 與 <code>|</code> 需留白的規則。</figcaption>
</figure>

### 靜態速查表：8 條現行內建規則

| 規則名稱 | 別名 | 規則說明 | 合法範例 |
| :--- | :--- | :--- | :--- |
| `lowercase` | — | 所有英文字母必須小寫；忽略非字母字元。 | `v2-config.2026.yml` |
| `camelcase` | `camelCase` | 小駝峰命名，僅允許英文字母與數字。 | `userProfileCard.ts` |
| `pascalcase` | `PascalCase` | 大駝峰命名，僅允許英文字母與數字。 | `UserProfileCard.tsx` |
| `snakecase` | `snake_case` | 蛇形命名，僅允許小寫字母、數字與底線（`_`）。 | `user_profile_card.py` |
| `screamingsnakecase` | `SCREAMING_SNAKE_CASE` | 全大寫蛇形命名，僅允許大寫字母、數字與底線（`_`）。 | `README.md`、`BUILD.bazel` |
| `kebabcase` | `kebab-case` | 烤肉串命名，僅允許小寫字母、數字與連字號（`-`）。 | `user-profile-card.js` |
| `regex` | — | 以 `^{pattern}$` 比對不含副檔名的檔名或目錄名稱。支援 `!` 否定與 `${0}`/`${1}` 目錄代入。 | `regex:${0}`、`regex:![0-9]+` |
| `exists` | — | 限制單層目錄內（非遞迴）符合條件的檔案或子目錄（搭配 `.dir`）數量須為 `N` 或 `N-M`。 | `.*: exists:0`、`.md: exists:1-3` |

---

## 5. `.ls-lint.yml` 設定語法

設定檔只有兩個頂層鍵：
- **`ls`**：定義目錄路徑（支援 Glob）與副檔名、子副檔名、萬用副檔名或 `.dir` 的對應規則。
- **`ignore`**：列出要直接略過的檔案、目錄或 Glob 模式（如 `.git`、`node_modules`、`"**/*.png"`、`bazel-*`）。

### 官方經典範例（子副檔名、萬用副檔名與目錄代入）

```yaml
ls:
  packages/*/{src,__tests__}:
    .js: kebab-case
    .ts: camelCase | PascalCase
    .d.ts: camelCase
    .spec.ts: camelCase | PascalCase
    .mock.ts: camelCase

  components/*:
    .ts: regex:${0}
    tests:
      .*: exists:0
      .test.ts: regex:${1}

ignore:
  - node_modules
```

語法重點解析：
- **`.dir`**：規範目錄本身名稱，並套用至子目錄（除非在更深層覆寫）。
- **前後留白的 `|`**：`.ts: camelCase | PascalCase` 代表符合其中任一條即通過。
- **目錄代入（`${0}`、`${1}`）**：在 `components/button/` 內，`regex:${0}` 要求必須存在符合 `button.ts` 的命名；進入 `components/button/tests/` 後，`${1}` 指向祖父目錄 `button`，因此 `.test.ts` 須命名為 `button.test.ts`，而 `.*: exists:0` 則禁止其他任何副檔名。
- **大括號展開**：`packages/*/{src,__tests__}` 可一次對每個套件的 `src` 與 `__tests__` 套用相同規則。

### 官方自舉範例（`ls-lint` 自己的 `.ls-lint.yml`）

`ls-lint` 本身也用 `.ls-lint.yml` 嚴格管控自身倉庫，例如禁止多餘的 `.png` / `.jpg` 並強制 Markdown 與 Bazel 檔案使用全大寫：

```yaml
ls:
  .dir: snake_case
  .*: snake_case
  .*.*: snake_case
  .*.*.*: exists:0
  .png: exists:0
  .jpg: exists:0
  .md: SCREAMING_SNAKE_CASE
  .bazel: SCREAMING_SNAKE_CASE
  .bazel.lock: SCREAMING_SNAKE_CASE
  examples/**: # allow only .yml files
    .dir: snake_case
    .*: exists:0
    .yml: kebab-case
  assets/**: # allow only .png files
    .dir: snake_case
    .*: exists:0
    .png: kebab-case
ignore:
  - .git
  - .github
  - genhtml
  - bazel-*
  - gha-*
  - deployments/npm/pnpm-lock.yaml
  - deployments/docker
  - .crush
```

### 設定解析流程

理解解析順序可以避免根目錄預設規則、萬用副檔名與子目錄覆寫互相衝突：

<figure class="mfig">
  <img src="/images/ls-lint-guide/fig02-config-resolution-flow.zh-hant.svg" alt="ls-lint 五步驟 .ls-lint.yml 設定解析流程圖" width="600" height="846" loading="lazy" />
  <figcaption>圖 4 — <code>.ls-lint.yml</code> 五步驟解析管線：設定檔載入合併、<code>ignore</code> 過濾、目錄／Glob 比對、副檔名特異度排序，最後評估規則並回傳結束代碼。</figcaption>
</figure>

---

## 6. CLI 參數、位置參數與結束代碼

指令格式：`ls-lint [options] [file|dir]*`

| 參數 | 預設值 | 用途說明 |
| :--- | :--- | :--- |
| `--config <path>` | `.ls-lint.yml` | **可重複指定。** 依序載入多份 YAML 設定；後載入的設定會透過 `maps.Copy` 覆寫相同 `ls` 鍵，`ignore` 清單則會合併、排序並去重。 |
| `--workdir <dir>` | `.` | 在掃描檔案系統前先切換工作目錄。 |
| `--error-output-format <fmt>` | `text` | 指定錯誤輸出格式：`text`（人類易讀）或 `json`（JavaScript Object Notation，方便 CI 解析、編輯器整合或 `lint-staged`）。 |
| `--warn` | `false` | 將違規訊息輸出至 `stdout` 而非 `stderr`，且結束代碼維持 `0`，適合舊專案漸進導入。 |
| `--debug` | `false` | 將計算後的 `ls` 索引、`ignore` 索引、所有已掃描／略過的檔案與目錄，以及耗時統計印至 `stdout`。 |
| `--version` | `false` | 顯示 `ls-lint <Version>` 與 `go <runtime.Version()>` 後以 `0` 結束。 |
| `--help` | — | 顯示指令用法與預設參數值。 |
| `[file\|dir]*` | *（整個 workdir）* | 可選的位置參數（`v2.3.0` 新增），只檢查指定的異動檔案或暫存目錄。 |

**結束代碼（Exit Codes）：**
- **`0`**：沒有發現任何違規、查詢 `--version`，或加上 `--warn` 時。
- **`1`**：發現一項以上違規（未加 `--warn`）；錯誤訊息輸出至 `stderr`。
- **非零致命錯誤（`log.Fatal`）**：設定檔無法讀取、YAML 語法錯誤、路徑正規化失敗或檔案系統錯誤。

---

## 7. 效能表現與實際採用案例

官方文件強調 `ls-lint` 能「在毫秒內檢查數千個檔案與目錄」。但需要誠實說明的是，**`ls-lint.org` 與 README 並未發布正式的跨工具效能基準測試表格**，因此本文不杜撰對比數據。官方公開的實際執行紀錄來自 `v2.2.0` 更新日誌中對自身倉庫執行 `--debug` 的輸出：

- **耗時：** `1 ms`
- **檢查檔案數：** `61`（略過 `5`）
- **檢查目錄數：** `24`（略過 `3`）

**為什麼能這麼快？** 因為它編譯為原生 Go 執行檔、只有 3 個直接相依套件、直接使用 `os.DirFS` 走訪目錄、透過 `golang.org/x/sync` 處理並行，且完全不需要啟動 Node.js 或 Python 執行期。

### 知名實際採用專案與組織

官方 README 與文件列出的代表性使用者包含：

- **前端與 JS 生態：** Vue.js 2（早期由 Evan You 合併的 PR）、Nuxt.js、Terser
- **開發工具與基礎設施：** Renovate（`renovatebot/renovate`）、Ansible（`ansible/ansible-hub-ui`）、Buildkite（`buildkite/docs`）
- **大型企業開源專案：** ByteDance（`web-infra-dev/garfish`）、Huawei（`DevCloudFE/vue-devui`）、Philips（`philips-software/amp-embedded-infra-lib`）、Red Hat（`pulp/pulp-ui`）

---

## 8. CI/CD、Pre-commit 與 Monorepo 實務範例

### GitHub Actions（`ls-lint/action@v2`）

```yaml
name: ls-lint
on: [pull_request, push]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ls-lint/action@v2
        # 可選輸入參數: config, workdir, error-output-format, warn, debug, paths
```

### 在 Monorepo 延伸共用組織設定

透過可重複的 `--config` 參數，將團隊共用規範與單一專案覆寫疊加使用：

```bash
ls-lint \
  --config node_modules/@your-company/ls-lint-global-config/.ls-lint.yml \
  --config .ls-lint.yml
```

### 搭配 `lint-staged` / Husky（`v2.3+`）

受惠於 `v2.3.0` 新增的位置參數 `[file|dir]*` 與 JSON 格式，`lint-staged` 可以只對本次暫存檔案執行檢查：

```json
{
  "*": "ls-lint --error-output-format json"
}
```

*（若偏好本機終端機直接閱讀文字輸出，移除 `--error-output-format json` 即可。）*

### 舊專案漸進式導入三步驟

1. **先觀測不擋 PR：** 在 CI 加上 `ls-lint --warn`，讓團隊看見既有的命名債而不中斷開發。
2. **先鎖新目錄：** 在 `.ls-lint.yml` 針對活躍開發目錄（例如 `apps/web/src/**`）訂立規則，舊目錄先列進 `ignore`。
3. **切換嚴格模式：** 移除 `--warn`，把 `ls-lint/action@v2` 設為必過檢查，再隨重構逐步縮減 `ignore` 清單。

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://ls-lint.org/" target="_blank" rel="noopener noreferrer">ls-lint Official Website</a> · <a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint (GitHub)</a> · <a href="https://github.com/loeffel-io/ls-lint/releases/tag/v2.3.2" target="_blank" rel="noopener noreferrer">v2.3.2 Release Notes</a> · <a href="https://github.com/loeffel-io/ls-lint/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a> · <a href="https://ls-lint.org/2.3/getting-started/introduction.html" target="_blank" rel="noopener noreferrer">Docs: Introduction (v2.3)</a> · <a href="https://ls-lint.org/2.3/getting-started/installation.html" target="_blank" rel="noopener noreferrer">Docs: Installation (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-basics.html" target="_blank" rel="noopener noreferrer">Docs: The Basics (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-rules.html" target="_blank" rel="noopener noreferrer">Docs: The Rules (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-command-line-interface.html" target="_blank" rel="noopener noreferrer">Docs: CLI (v2.3)</a> · <a href="https://ls-lint.org/2.3/prologue/changelog.html" target="_blank" rel="noopener noreferrer">Docs: Changelog (v2.3)</a> · <a href="https://ls-lint.org/blog/announcements/v2.3.0.html" target="_blank" rel="noopener noreferrer">v2.3.0 Announcement</a> · <a href="https://github.com/ls-lint/action" target="_blank" rel="noopener noreferrer">ls-lint/action (GitHub)</a> · <a href="https://formulae.brew.sh/formula/ls-lint" target="_blank" rel="noopener noreferrer">Homebrew Formula</a> · <a href="https://www.npmjs.com/package/@ls-lint/ls-lint" target="_blank" rel="noopener noreferrer">npm Package (@ls-lint/ls-lint)</a></p>
