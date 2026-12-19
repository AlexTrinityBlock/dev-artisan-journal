---
title: "如何打造可安裝的 Agent Skill 與 Claude Code Plugin 儲存庫"
description: "以 AlexTrinityBlock/know-your-artifact 為實戰範例，逐步示範如何用單一 GitHub 儲存庫同時支援 npx skills add、-a claude-code、/plugin marketplace add 與 /plugin install 四種安裝方式。"
pubDate: 2026-12-19T15:50:00+01:00
category: "AI Engineering"
tags: ["Agent Skills", "Claude Code", "Plugins", "Developer Tools", "Open Source"]
keywords: ["Agent Skills", "Claude Code plugin", "npx skills add", "plugin marketplace", "SKILL.md", "marketplace.json", "plugin.json", "know-your-artifact", "AlexTrinityBlock", "skills.sh", "漸進式揭露", "YAML frontmatter", "GitHub Actions", "CI 驗證", "教學"]
featured: true
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "編輯室風格封面圖，呈現單一 Agent Skill 儲存庫如何同時服務 npx skills CLI 與 Claude Code Plugin Marketplace"
---

# 如何打造可安裝的 Agent Skill 與 Claude Code Plugin 儲存庫

寫出好用的提示詞不難，難的是把工作流程封裝成有版本管理、可分享、一行指令就能安裝到不同程式開發代理（Agent）的套件。只要搭配正確的目錄結構與兩個輕量的 **JSON**（JavaScript Object Notation，JavaScript 物件表示法）描述檔，單一 GitHub 儲存庫（Repository）就能同時支援跨代理的 `skills` **CLI**（Command-Line Interface，命令列介面）與原生的 Claude Code Plugin Marketplace——不需要建置步驟、不需要自架伺服器，也不必再要使用者手動複製貼上。本文以 [`AlexTrinityBlock/know-your-artifact`](https://github.com/AlexTrinityBlock/know-your-artifact)（`@alextrinityblock/know-your-artifact` v0.1.0，**MIT** — Massachusetts Institute of Technology，麻省理工學院授權條款 © 2026 Wei-Chun, Hsiao）為具體範例，這是一個「理解檢核閘門（comprehension gate）」類型的 **Agent Skill**，要求 **LLM**（Large Language Model，大型語言模型）在真正動工前，先以使用者的母語教學並出題測驗。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact (GitHub)</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md" target="_blank" rel="noopener noreferrer">skills/know-your-artifact/SKILL.md</a> · <a href="https://github.com/vercel-labs/skills" target="_blank" rel="noopener noreferrer">vercel-labs/skills CLI</a> · <a href="https://www.skills.sh/" target="_blank" rel="noopener noreferrer">skills.sh Directory</a> · <a href="https://agentskills.io/home" target="_blank" rel="noopener noreferrer">Agent Skills Specification</a> · <a href="https://code.claude.com/docs/en/plugins/overview" target="_blank" rel="noopener noreferrer">Claude Code Plugins Overview</a> · <a href="https://code.claude.com/docs/en/plugins/create-marketplace" target="_blank" rel="noopener noreferrer">Create a Claude Code Plugin Marketplace</a></p>

<figure class="fig">
  <img src="/images/know-your-artifact/banner.avif" alt="know-your-artifact 官方橫幅美術圖，呈現 LLM 在執行工作前先向人類教學與測驗的理解檢核閘門流程" width="1200" height="675" loading="eager" />
  <figcaption>圖 1 — 取自 <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact</a> 的官方橫幅 <code>assets/banner.webp</code>。此儲存庫封裝了一個在產出程式碼或文字前確保人類理解的 Agent Skill。</figcaption>
</figure>

## 目標：四道安裝指令，一套儲存庫

發布 **Agent Skill**（以 `SKILL.md` 指示檔為核心、可搭配參考文件與腳本的可攜式目錄）時，最好讓讀者能用自己習慣的生態系一鍵安裝。請將 `<owner>` 換成你的 GitHub 帳號或組織名稱，`<repo>` 換成儲存庫名稱。只要同時遵守兩套慣例，同一個儲存庫就能直接支援下列四道指令：

```bash
# 1. 透過 skills CLI 進行跨代理互動式安裝
npx skills add <owner>/<repo>

# 2. 指定直接安裝至 Claude Code
npx skills add <owner>/<repo> -a claude-code

# 3. 將 GitHub 儲存庫註冊為 Claude Code Plugin Marketplace
/plugin marketplace add <owner>/<repo>

# 4. 從該 Marketplace 安裝外掛程式
/plugin install <plugin>@<marketplace>
```

以 `AlexTrinityBlock/know-your-artifact` 為實際範例，四道指令分別如下：

```bash
npx skills add AlexTrinityBlock/know-your-artifact
npx skills add AlexTrinityBlock/know-your-artifact -a claude-code
/plugin marketplace add AlexTrinityBlock/know-your-artifact
/plugin install know-your-artifact@know-your-artifact
```

### 四種安裝指令對照表

| 指令 | 執行位置 | 讀取的檔案 | 適用情境 | 作用範圍與行為 |
| :--- | :--- | :--- | :--- | :--- |
| `npx skills add <owner>/<repo>` | 系統終端機 | `skills/<name>/SKILL.md` | 使用多種 AI 開發代理的跨平台團隊 | 透過 `npx`（Node Package Execute）執行 [`vercel-labs/skills`](https://github.com/vercel-labs/skills) CLI，並互動式選擇目標代理與安裝範圍 |
| `npx skills add <owner>/<repo> -a claude-code` | 系統終端機 | `skills/<name>/SKILL.md` | 只需安裝到 Claude Code 的腳本或 CI（持續整合）自動化流程 | 與上一道指令相同，但加上 `-a claude-code` 會跳過選擇提示，直接針對 Claude Code 安裝 |
| `/plugin marketplace add <owner>/<repo>` | Claude Code 內部 | `.claude-plugin/marketplace.json` | 註冊可重複使用的外掛目錄（**Marketplace**，外掛市集） | 將該 GitHub 儲存庫加入 Claude Code 的已知外掛來源；本身尚未安裝外掛 |
| `/plugin install <plugin>@<marketplace>` | Claude Code 內部 | `.claude-plugin/plugin.json` 與 `skills/` | 完成 Claude Code 原生外掛安裝 | 依 `<marketplace>` 內的 `source` 路徑（此處為 `"./"`）解析 `<plugin>` 並啟用其中的 Skill |

> **為什麼同時支援雙通道？** `skills` CLI（收錄於 [skills.sh](https://www.skills.sh/)）依循開放的 [Agent Skills 規範](https://agentskills.io/home)，專注於可攜式的 `SKILL.md` 目錄。Claude Code 原生的 `/plugin` 系統則在同一份 `skills/` 上層加上 Marketplace 探索、外掛中繼資料與版本更新能力。同時支援兩者只需要多維護兩個極短的 JSON 檔案。

<figure class="fig">
  <img src="/images/know-your-artifact/fig01-dual-channel-architecture.svg" alt="單色架構圖，呈現單一 GitHub 儲存庫同時供應兩條安裝通道：npx skills CLI 讀取 skills/SKILL.md，Claude Code /plugin 讀取 .claude-plugin/marketplace.json 與 plugin.json" width="960" height="440" loading="lazy" />
  <figcaption>圖 2 — 單一可安裝儲存庫的雙通道架構。兩條分發路徑最終都匯聚到同一份 <code>skills/&lt;skill-name&gt;/SKILL.md</code>，避免重複維護。</figcaption>
</figure>

## 參考儲存庫結構拆解（`know-your-artifact`）

以下為 [`AlexTrinityBlock/know-your-artifact`](https://github.com/AlexTrinityBlock/know-your-artifact) v0.1.0 的實際目錄結構。每個檔案的職責都很單純，分別負責分發、探索、文件、授權或自動化驗證：

```text
know-your-artifact/
├── .claude-plugin/
│   ├── marketplace.json          # 宣告此儲存庫為 Plugin Marketplace
│   └── plugin.json               # 宣告外掛名稱、版本、作者與授權
├── .github/
│   └── workflows/
│       └── validate.yml          # 自動驗證 JSON、Frontmatter、README 與 npm pack
├── assets/
│   └── banner.webp               # 儲存庫主視覺（透過 package.json 一併封裝）
├── skills/
│   └── know-your-artifact/
│       ├── SKILL.md              # 必備入口檔，含 YAML Frontmatter
│       ├── scripts/
│       │   └── .gitkeep          # 預留給選用輔助腳本的目錄
│       └── references/
│           ├── INDEX.md          # 領域路由索引（Progressive Disclosure）
│           ├── coding/           # 7 份工程領域指南
│           │   ├── api-design.md
│           │   ├── cicd-and-deployment.md
│           │   ├── database.md
│           │   ├── design-patterns.md
│           │   ├── security.md
│           │   ├── tech-stack-selection.md
│           │   └── testing-and-qa.md
│           ├── art/              # 2 份視覺與介面指南
│           │   ├── accessibility.md
│           │   └── web-ui.md
│           ├── writing/          # 3 份寫作與文件指南
│           │   ├── academic-and-research.md
│           │   ├── copy-and-content.md
│           │   └── technical-docs.md
│           └── explanation-to-human/
│               └── guide.md      # 1 份教學與測驗引導指南
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                       # MIT 授權條款 © 2026 Wei-Chun, Hsiao
├── README.md                     # 英文說明文件
├── README.zh-TW.md               # 繁體中文說明文件
└── package.json                  # npm 套件中繼資料與封裝檔案白名單
```

這裡在四個領域資料夾（`coding/`、`art/`、`writing/`、`explanation-to-human/`）下共有 **13 份參考指南**，並以 `references/INDEX.md` 作為分流索引。刻意不把所有內容塞進 `SKILL.md` 正是 **漸進式揭露（Progressive Disclosure）** 的設計原則：代理在啟動時只載入精簡的 `SKILL.md` 摘要，確認使用者的產出類型後，才按需讀取對應的 `references/*.md`。

<figure class="fig">
  <img src="/images/know-your-artifact/fig02-progressive-disclosure-tree.svg" alt="單色樹狀圖，呈現 skills/know-your-artifact 內的漸進式揭露結構：先載入 SKILL.md，再透過 references/INDEX.md 分流至 coding（7 份）、writing（3 份）、art（2 份）與 explanation-to-human（1 份）" width="960" height="460" loading="lazy" />
  <figcaption>圖 3 — <code>skills/know-your-artifact/</code> 的漸進式揭露架構。將路由（<code>SKILL.md</code> 與 <code>INDEX.md</code>）和 13 份領域指南分離，既能壓低常駐上下文消耗，又能維持完整的檢核深度。</figcaption>
</figure>

## 十分鐘動手做：六步驟建立自己的 Skill 儲存庫

將下列範例中的 `my-skill`、`<owner>` 與 `<repo>` 換成你自己的名稱，即可直接複製使用。

### 步驟 1 — 建立目錄骨架

即使儲存庫只有單一 Skill，也建議一律放在 `skills/<skill-name>/` 底下。無論是 `skills` CLI 或 Claude Code Plugin 都會自動探索這個巢狀路徑，未來若要新增第二個 Skill 也不會破壞既有用戶的安裝路徑。

```bash
mkdir -p my-skill-repo/.claude-plugin \
  my-skill-repo/.github/workflows \
  my-skill-repo/skills/my-skill/references \
  my-skill-repo/skills/my-skill/scripts
touch my-skill-repo/skills/my-skill/scripts/.gitkeep # 空白佔位檔，讓 Git 追蹤空資料夾
```

### 步驟 2 — 撰寫 `skills/<skill-name>/SKILL.md`

每個 Agent Skill 都必須以 **Frontmatter（前置中繼資料）** 開頭——那是檔案最上方由 `---` 包住的 **YAML**（YAML Ain't Markup Language）區塊。`name` 與 `description` 都不可為空：代理會根據 `description` 判斷*何時*啟用該 Skill，而人類會在 CLI 選單與外掛清單中看到 `name`。

```markdown
---
name: my-skill
description: Brief third-person description of what this skill does and when an agent should invoke it.
---

# My Skill

State the goal in one short paragraph.

## Workflow
1. Identify the artifact or task domain.
2. Read the matching guide in `references/INDEX.md`.
3. Execute the steps and verify before finishing.
```

> **撰寫建議：** 把 `SKILL.md` 當作「路由器與檢查清單」，而不是長篇教科書。將詳細規範、邊界條件與範例放進 `references/`，再由 `SKILL.md` 或 `references/INDEX.md` 連結過去。你可以直接參考實際上線的 [`skills/know-your-artifact/SKILL.md`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md)。

### 步驟 3 — 新增 `.claude-plugin/plugin.json`

這個描述檔專供 Claude Code 讀取外掛資訊。以下為 [`AlexTrinityBlock/know-your-artifact/.claude-plugin/plugin.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/plugin.json) 的完整內容：

```json
{
  "name": "know-your-artifact",
  "version": "0.1.0",
  "description": "An Agent Skill that requires the LLM to teach and quiz the human in their own language before work proceeds.",
  "author": {
    "name": "Wei-Chun, Hsiao"
  },
  "repository": "https://github.com/AlexTrinityBlock/know-your-artifact",
  "license": "MIT",
  "keywords": ["claude-code", "skill", "agent-skills"]
}
```

建立自己的外掛時，請讓 `name` 保持小寫 **kebab-case**（小寫單字以連字號連接，例如 `my-skill`），並讓 `version` 與 `package.json` 保持同步，以利管理版本標籤、**npm**（Node Package Manager，Node 套件管理器）中繼資料與更新。

### 步驟 4 — 新增 `.claude-plugin/marketplace.json`

這個檔案讓你的 GitHub 儲存庫成為自架 **Marketplace（外掛市集）**，使用者就能執行 `/plugin marketplace add <owner>/<repo>` 與 `/plugin install <plugin>@<marketplace>`。以下為 [`AlexTrinityBlock/know-your-artifact/.claude-plugin/marketplace.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/marketplace.json) 的完整內容：

```json
{
  "name": "know-your-artifact",
  "owner": {
    "name": "Wei-Chun, Hsiao"
  },
  "plugins": [
    {
      "name": "know-your-artifact",
      "description": "An Agent Skill that requires the LLM to teach and quiz the human in their own language before work proceeds.",
      "source": "./"
    }
  ]
}
```

關鍵欄位是 `"source": "./"`。因為 `plugin.json` 與 `skills/` 都位於同一個儲存庫根目錄，將 `source` 指向 `"./"` 就能讓單一儲存庫同時扮演市集目錄與外掛本體。請留意 `/plugin install <plugin>@<marketplace>` 的語法中，`@` 左側對應 `plugins[].name`，右側對應最外層的 `name`。

### 步驟 5 — 新增 `package.json`（選用，但強烈建議用於打包紀律與 npm）

即使你只透過 GitHub 分發，一份乾淨的 `package.json` 仍能透過 `engines` 規範最低 **Node.js**（JavaScript 執行環境）版本、以 `files` 白名單避免開發雜檔外洩進 **tarball**（`.tgz` 壓縮封裝檔），並支援 `npm pack --dry-run` 檢查。其中的 `@alextrinityblock/know-your-artifact` 採用 **Scoped Package（具名空間套件，`@scope/name`）** 格式，而 `publishConfig.access: "public"` 允許將其公開發布至 npm。以下摘自 [`AlexTrinityBlock/know-your-artifact/package.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/package.json) 的核心欄位：

```json
{
  "name": "@alextrinityblock/know-your-artifact",
  "version": "0.1.0",
  "license": "MIT",
  "publishConfig": {
    "access": "public"
  },
  "engines": {
    "node": ">=18"
  },
  "files": [
    "skills/",
    ".claude-plugin/",
    "assets/",
    "README.md",
    "README.zh-TW.md",
    "LICENSE"
  ]
}
```

### 步驟 6 — 在 `.github/workflows/validate.yml` 加入自動化驗證

`marketplace.json` 裡少一個逗號，或 `SKILL.md` 漏掉 `description`，都會讓安裝無聲失敗。透過 GitHub Actions 建置 **CI/CD**（Continuous Integration / Continuous Delivery，持續整合／持續交付）能在每次 push 與 pull request 時攔截打包錯誤。`know-your-artifact` 的 `.github/workflows/validate.yml` 執行四項檢查：

1. **JSON 語法驗證**：檢查 `package.json`、`.claude-plugin/plugin.json` 與 `.claude-plugin/marketplace.json`。
2. **YAML Frontmatter 驗證**：確認 `skills/know-your-artifact/SKILL.md` 內的 `name` 與 `description` 欄位皆存在且非空。
3. **說明文件存在檢查**：確認 `README.md` 與 `README.zh-TW.md` 皆存在。
4. **`npm pack --dry-run` 預演打包**：**Dry-Run（預演執行）**會模擬封裝流程而不實際發布或產生壓縮檔，確保 `files` 白名單不多也不少。

<figure class="fig">
  <img src="/images/know-your-artifact/fig03-ci-validation-flow.svg" alt="單色水平 CI/CD 驗證管線圖，呈現四項自動化檢查：JSON 語法檢查、SKILL.md YAML Frontmatter 檢查、README 存在檢查與 npm pack --dry-run" width="960" height="300" loading="lazy" />
  <figcaption>圖 4 — 對應 <code>.github/workflows/validate.yml</code> 的四階段 CI 驗證流程，在變更推送給使用者前先攔截常見的安裝錯誤。</figcaption>
</figure>

以下為可直接複製使用的精簡版 workflow（請將 `know-your-artifact` 換成你的 Skill 目錄名；若只有單一語言可移除 `README.zh-TW.md` 檢查）：

```yaml
name: Validate
on: [push, pull_request]
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Validate JSON manifests
        run: |
          node -e "
            for (const f of ['package.json', '.claude-plugin/plugin.json', '.claude-plugin/marketplace.json']) {
              JSON.parse(require('fs').readFileSync(f, 'utf8'));
              console.log('OK:', f);
            }
          "
      - name: Validate SKILL.md frontmatter
        run: |
          node -e "
            const fs = require('fs');
            const text = fs.readFileSync('skills/know-your-artifact/SKILL.md', 'utf8');
            const m = text.match(/^---\n([\s\S]*?)\n---/);
            if (!m) throw new Error('Missing YAML frontmatter');
            for (const key of ['name', 'description']) {
              const line = m[1].split('\n').find(l => l.startsWith(key + ':'));
              if (!line || !line.slice(key.length + 1).trim()) {
                throw new Error('Missing or empty frontmatter field: ' + key);
              }
            }
            console.log('OK: SKILL.md frontmatter');
          "
      - name: Check required documentation
        run: |
          test -f README.md && test -f README.zh-TW.md
      - name: Dry-run package tarball
        run: npm pack --dry-run
```

## 術語速查表（Glossary）

| 術語／縮寫 | 全名 | 在本文中的白話含義 |
| :--- | :--- | :--- |
| **Agent Skill** | Agent Skill（`SKILL.md` 套件） | 以指示檔、參考指南與選用腳本組成的可攜資料夾，教導 AI 開發代理執行可重複的工作流程。 |
| **LLM** | Large Language Model（大型語言模型） | 負責閱讀 `SKILL.md` 並執行或講解工作流程的底層 AI 模型。 |
| **CLI** | Command-Line Interface（命令列介面） | 如 `npx skills` 等在終端機執行的文字介面工具。 |
| **npm** | Node Package Manager（Node 套件管理器） | Node.js 預設的套件管理器，透過 `package.json` 設定，本文用於執行 `npm pack --dry-run`。 |
| **npx** | Node Package Execute | 隨 npm 附帶的執行器，免全域安裝即可直接執行 CLI 套件（例如 `skills`）。 |
| **Node.js** | Node.js JavaScript Runtime（執行環境） | 負責執行 `npx`、`npm` 與 GitHub Actions 驗證腳本的 JavaScript 執行環境。 |
| **Scoped Package** | Scoped npm Package（`@scope/name`） | 帶有命名空間前綴的套件名稱（如 `@alextrinityblock/know-your-artifact`），便於歸類於個人或組織之下。 |
| **JSON** | JavaScript Object Notation（JavaScript 物件表示法） | 用於 `plugin.json`、`marketplace.json` 與 `package.json` 的結構化鍵值文字格式。 |
| **YAML** | YAML Ain't Markup Language | 用於 `SKILL.md` Frontmatter 與 `.github/workflows/validate.yml` 的易讀設定格式。 |
| **Frontmatter** | YAML Frontmatter（前置中繼資料） | 位於 `SKILL.md` 頂端、由 `---` 包住的 `name` 與 `description` 區塊。 |
| **Marketplace** | Claude Code Plugin Marketplace（外掛市集） | 包含 `.claude-plugin/marketplace.json`、用來列出可安裝外掛的 GitHub 儲存庫。 |
| **Progressive Disclosure** | Progressive Disclosure（漸進式揭露） | 啟動時先載入精簡索引（`SKILL.md`／`INDEX.md`），有需要才讀取詳細 `references/*.md` 的設計。 |
| **CI/CD** | Continuous Integration / Continuous Delivery（持續整合／持續交付） | 在每次 push 與 pull request 自動執行驗證的管線（本文使用 GitHub Actions）。 |
| **Dry-Run** | Dry-Run（預演執行，`npm pack --dry-run`） | 模擬打包以檢視會納入哪些檔案，但不實際發布或產生壓縮檔。 |
| **MIT** | Massachusetts Institute of Technology License | 寬鬆的開源授權條款，保留版權聲明即可自由使用、修改與散布。 |
| **Repository** | Git／GitHub 儲存庫 | 託管於 GitHub（`<owner>/<repo>`）的版本控制資料夾，同時供應兩種安裝通道。 |

## 發布前檢查清單

在對外公開你的儲存庫之前，請逐項確認：

- `skills/<skill-name>/SKILL.md` 具備非空的 `name` 與 `description` YAML Frontmatter。
- `.claude-plugin/plugin.json` 與 `.claude-plugin/marketplace.json` 皆為合法 JSON，且外掛／市集名稱一致。
- `README.md` 已列出四道實際可用的安裝指令（填入真實的 `<owner>/<repo>` 與 `<plugin>@<marketplace>`）。
- `LICENSE` 清楚標示著作權與授權條款（例如 MIT）。
- GitHub Actions 全數綠燈通過，且 `npm pack --dry-run` 輸出的檔案清單乾淨無雜檔。

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED SOURCES</span> <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md" target="_blank" rel="noopener noreferrer">skills/know-your-artifact/SKILL.md</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/marketplace.json" target="_blank" rel="noopener noreferrer">.claude-plugin/marketplace.json</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/plugin.json" target="_blank" rel="noopener noreferrer">.claude-plugin/plugin.json</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/package.json" target="_blank" rel="noopener noreferrer">package.json</a> · <a href="https://github.com/vercel-labs/skills" target="_blank" rel="noopener noreferrer">vercel-labs/skills</a> · <a href="https://www.skills.sh/" target="_blank" rel="noopener noreferrer">skills.sh</a> · <a href="https://agentskills.io/home" target="_blank" rel="noopener noreferrer">Agent Skills Specification</a> · <a href="https://code.claude.com/docs/en/plugins/overview" target="_blank" rel="noopener noreferrer">Claude Code Plugins Overview</a> · <a href="https://code.claude.com/docs/en/plugins/create-marketplace" target="_blank" rel="noopener noreferrer">Claude Code — Create a Plugin Marketplace</a></p>
