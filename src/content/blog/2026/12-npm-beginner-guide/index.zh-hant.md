---
title: "從零開始認識 npm：生態系、申請帳號到發布你的第一個套件"
description: "專為初學者打造的 npm 完整入門指南：從白話理解 JavaScript 套件生態系、package.json、語意化版本（SemVer）、2026 最新帳號安全（2FA、工作階段權杖、OIDC 信任發布），到手把手發布你的第一個套件。"
pubDate: 2026-12-19T12:35:00+01:00
category: "Engineering"
tags: ["npm", "JavaScript", "Node.js", "Package Manager", "package.json", "Semantic Versioning", "CLI", "Open Source", "Web Development", "Two-Factor Authentication", "OIDC", "Trusted Publishing", "Tutorial", "Developer Tools", "Beginner Guide"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "npm 初學者完整入門指南封面，呈現 npm 生態系三大支柱、帳號安全設定與首次發布套件流程"
---

# 從零開始認識 npm：生態系、申請帳號到發布你的第一個套件

每一位 JavaScript 開發者最終都會在終端機敲下 `npm install`。這行簡短的指令背後，其實連接著全球規模最大的開源軟體目錄。這篇教學假設你完全沒有套件打包經驗：我們會先用白話建立對 **npm** 生態系的正確認知，接著帶你以 **2026 年最新安全規範** 申請帳號（避開網路上早已過時的教學文章），最後親手建立、測試並發布你的第一個可重用套件。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a> · <a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a> · <a href="https://docs.npmjs.com/creating-a-new-npm-user-account" target="_blank" rel="noopener noreferrer">Creating a new user account on the public registry | npm Docs</a> · <a href="https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/" target="_blank" rel="noopener noreferrer">npm classic tokens revoked, session-based auth and CLI token management now available - GitHub Changelog</a> · <a href="https://docs.npmjs.com/trusted-publishers" target="_blank" rel="noopener noreferrer">Trusted publishing for npm packages | npm Docs</a></p>

---

## 第一部分：從零認識 npm 生態系

你可以把 **npm** 想像成 **JavaScript 開發者的 App Store，或是一座標準化零件倉庫**。開發網頁應用時，你不需要每次都重寫日期格式化、HTTP 用戶端或測試框架；相反地，你可以直接從貨架上取用經過驗證的積木（「套件」）。而當你寫出一個實用的小工具時，也能把它放回貨架上分享給全世界。

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-brand-ecosystem.avif" alt="npm 官方品牌視覺，代表 JavaScript 套件管理員生態系" width="1200" height="420" loading="lazy" />
  <figcaption>圖 1 — <code>npm</code> 官方品牌視覺，代表全球最大的 JavaScript 套件生態系。來源：<a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a>。</figcaption>
</figure>

> **官方冷知識：** 雖然幾乎所有人都以為 `npm` 是「Node Package Manager」的縮寫，但它**官方上並不是縮寫**。官方命令列工具（CLI）儲存庫（`npm/cli`）僅以 *"npm - a JavaScript package manager"* 來自我介紹。從歷史上來看，專案刻意把小寫的 `npm` 當作獨立名稱，而非任何縮寫字的展開。

### npm 的三大支柱

你與 npm 的所有互動，都圍繞著三個彼此相連的組件：

1. **網站（`npmjs.com`）** — 瀏覽器端的商店櫥窗。你可以在這裡搜尋套件、閱讀說明文件、查看每週下載量、檢視安全公告，並管理帳號或組織設定。
2. **命令列介面 CLI（Command-Line Interface，`npm`）** — 你在終端機裡執行的指令工具。包括 `npm install`、`npm run test`、`npm login` 與 `npm publish`，都是由它替你與登錄庫溝通。
3. **套件登錄庫 Registry（`registry.npmjs.org`）** — 龐大的公開資料庫，存放所有 JavaScript 套件、歷史版本、中繼資料與完整性雜湊校驗碼。

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-three-pillars.zh-hant.svg" alt="說明 npm 三大支柱（網站 npmjs.com、CLI 工具 npm、套件登錄庫 registry.npmjs.org）與本地端 JavaScript 專案連線關係的架構圖" width="960" height="400" loading="lazy" />
  <figcaption>圖 2 — <code>npm</code> 三大支柱如何將本地端專案資料夾（<code>package.json</code>、<code>package-lock.json</code> 與 <code>node_modules/</code>）連接至公開生態系。來源：<a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a>。</figcaption>
</figure>

### 與 Node.js 的關係

**npm 隨 Node.js（讓你在瀏覽器之外的電腦或伺服器上執行 JavaScript 的執行環境）一同內建安裝。** 當你下載並安裝 Node.js（對初學者而言，建議選擇 **LTS** 長期支援版本），系統就會自動附上 `npm` CLI。打開終端機輸入以下指令確認兩者的版本：

```bash
node -v
npm -v
```

畫面上應該會印出兩組版本號（例如 `v22.x.x` 與 `11.x.x`）。如果終端機提示找不到指令，請先參考官方說明 [Downloading and installing Node.js and npm | npm Docs](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm) 完成 Node.js 安裝。

### 每個 npm 專案裡的核心檔案

當你執行 `npm init` 並安裝幾個函式庫後，專案資料夾裡會出現以下核心檔案與欄位：

| 檔案／欄位 | 白話比喻 | 實際作用 | 要提交到 Git 嗎？ |
| :--- | :--- | :--- | :--- |
| **`package.json`** | **食譜卡片** | **JSON**（*JavaScript Object Notation*，純文字結構化資料格式）檔案，記錄專案名稱、版本、程式進入點、腳本指令，以及所需的套件版本*範圍*。 | **要** |
| **`package-lock.json`** | **精確採買收據** | **鎖定檔（Lockfile）**：鎖定每個套件（含子相依套件）解析後的確切版本、下載來源與密碼學完整性雜湊，確保每位隊友安裝的結果完全一致。 | **要** |
| **`node_modules/`** | **塞滿食材的儲藏室** | 存放實際下載回來的套件原始碼。體積龐大，而且隨時可以用 `npm install` 重新產生。 | **不要**（加入 `.gitignore`） |
| **`dependencies`** | **料理本身**需要的食材 | 應用程式或套件在正式執行時期必須用到的函式庫（例如 `chalk`、`express`、`react`）。 | 位於 `package.json` 內 |
| **`devDependencies`** | 做菜時用到的**廚房工具** | 僅在開發、測試、檢查程式碼或打包階段需要的工具（例如 `vitest`、`eslint`、`typescript`）。 | 位於 `package.json` 內 |

### 語意化版本（SemVer）

npm 上的套件普遍遵循 **語意化版本（Semantic Versioning）** 格式 `MAJOR.MINOR.PATCH`，用三個數字告訴使用者升級可能帶來的風險：

- **`MAJOR`（主版本號）**：包含**破壞性變更（breaking changes）**，使用者可能需要修改程式碼才能相容。
- **`MINOR`（次版本號）**：新增**向下相容的新功能**。
- **`PATCH`（修訂版本號）**：修復**向下相容的錯誤（bug fixes）**。

在 `package.json` 裡，你常會看到版本號前面帶著兩種符號：

- **插入號（`^1.2.3`）** — `npm install` 的預設值。允許更新**次版本與修訂版本**，只要最左側的非零數字不變即可（因此 `^1.2.3` 代表 `>=1.2.3 <2.0.0`）。
- **波浪號（`~1.2.3`）** — 相對保守。有指定次版本時，僅允許更新**修訂版本**（因此 `~1.2.3` 代表 `>=1.2.3 <1.3.0`）。

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-semver-anatomy.zh-hant.svg" alt="拆解語意化版本 MAJOR.MINOR.PATCH 數字含義並比較插入號（^）與波浪號（~）更新範圍的圖解" width="960" height="360" loading="lazy" />
  <figcaption>圖 3 — 語意化版本（<code>MAJOR.MINOR.PATCH</code>）結構拆解，以及插入號（<code>^</code>）與波浪號（<code>~</code>）如何控制自動更新範圍。來源：<a href="https://docs.npmjs.com/about-semantic-versioning" target="_blank" rel="noopener noreferrer">About semantic versioning | npm Docs</a>。</figcaption>
</figure>

### npm vs. Yarn vs. pnpm vs. Bun 比較

在其他教學中，你也會看到另外幾款 JavaScript 套件管理工具。好消息是：**這四款工具都讀取 `package.json`，也都能從 npm 登錄庫下載套件**。以下提供客觀的橫向對照：

| 工具 | 隨 Node.js 內建？ | 鎖定檔（Lockfile） | 磁碟與安裝策略 | 適合了解的重點 |
| :--- | :--- | :--- | :--- | :--- |
| **`npm`** | **是**（內建） | `package-lock.json` | 標準 `node_modules/` 樹狀結構 | 通用預設標準；初學者完全不需要額外安裝。 |
| **`Yarn`** | 否 | `yarn.lock` | 傳統 `node_modules/` 或 Plug'n'Play（PnP，無 `node_modules/` 資料夾） | 常見於大型 Monorepo（單一儲存庫管理多個專案）；工作區（Workspace）功能成熟。 |
| **`pnpm`** | 否 | `pnpm-lock.yaml` | 內容尋址全域快取 + 符號連結（symlink，指向共用檔案的捷徑） | 磁碟利用率極高；嚴格的相依隔離可避免幽靈匯入問題。 |
| **`Bun`** | 否（獨立執行時期） | `bun.lock` | 高速原生快取 + 一體化執行時期 | 將執行時期、測試器、打包器與套件管理員整合於單一執行檔。 |

> **為什麼本教學使用 `npm` 指令？** 因為 `npm` 直接隨 Node.js 附帶，也是官方發布流程文件的基準工具。先熟練 `package.json`、SemVer 與登錄庫運作原理之後，未來日常安裝想切換到 `pnpm`、`Yarn` 或 `Bun` 都會非常輕鬆。

---

## 第二部分：申請 npm 帳號與設定 2026 最新安全機制

你**不需要**帳號就能安裝公開套件；只有當你打算**發布**自己的套件、管理組織或設定發布權限時，才需要註冊 npm 帳號。

### 步驟 1：在瀏覽器註冊帳號

1. 打開瀏覽器前往 [https://www.npmjs.com/signup](https://www.npmjs.com/signup)。
2. 填寫 **使用者名稱（Username）**：
   - 必須**全部小寫**且符合網址安全字元規定。
   - 請仔細檢查拼字——這個名稱可能會出現在你日後發布的每一個作用域套件中（例如 `@alex-dev/hello-greet`）。
3. 填寫 **電子郵件（Email）**：
   - **公開隱私提醒：** 你的 npm 帳號電子郵件會**公開顯示**在已發布套件的中繼資料與公開記錄裡。若不想暴露個人主要信箱，建議使用專用的別名或公開開發者信箱。
4. 設定一組**高強度且不重複的密碼**（強烈建議搭配密碼管理器）。
5. 點擊 **Create an Account**，並前往信箱點擊驗證連結完成**電子郵件驗證**。**未驗證信箱前無法發布任何套件。**

### 步驟 2：啟用雙重驗證（2FA）

在發布任何套件之前，請先進入個人設定的 **Account Settings** 開啟 **2FA（雙重驗證）**。現代 npm 安全政策高度要求發布帳號啟用 2FA，避免密碼一旦外洩就被用於供應鏈攻擊。

你有兩種主要選擇：

- **安全金鑰／WebAuthn／Passkey 通行金鑰（推薦）：** 透過 **WebAuthn**（瀏覽器驗證標準）使用實體安全金鑰（如 YubiKey）或裝置內建生物辨識（Touch ID、Face ID、Windows Hello），不僅操作快速，還具備抗釣魚能力。
- **驗證器 App（TOTP，基於時間的一次性密碼）：** 使用 1Password、Authy、Google Authenticator 或 Bitwarden 等應用程式產生 6 位數動態驗證碼。

> **千萬別略過復原碼（Recovery Codes）。** 啟用 2FA 後，npm 會立即顯示一組一次性復原碼。請馬上存進密碼管理器（或妥善列印保管）。萬一手機或安全金鑰遺失，這是你最快救回帳號的管道。

### 步驟 3：務必知道的 2025–2026 驗證與權杖重大變革

如果你在舊文章裡看到「去建立一組 Classic Publish Token，貼進 `.npmrc` 就能發布」的教學，**請立刻跳過那些過時做法**。npm 在 2025 年底至 2026 年全面翻新了驗證機制：

1. **經典權杖（Classic Tokens）已全面走入歷史：** npm 已於 **2025 年 11 月 5 日** 停用經典權杖的新增功能，並於 **2025 年 12 月永久撤銷所有剩餘的經典權杖**（詳見 [GitHub Changelog 官方公告](https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/)）。
2. **互動式 `npm login` 改發短效工作階段權杖：** 現在於終端機執行 `npm login` 會啟動瀏覽器／驗證流程，並核發一組僅 **2 小時有效的工作階段權杖（session token）**，不再是永久憑證。你可以隨時執行 `npm whoami` 確認目前登入身分。
3. **細粒度存取權杖（Granular Access Tokens）：** 若某些腳本或自動化 CI 環境尚未支援 **OpenID Connect（OIDC）** 而必須使用權杖，請改建立精準限縮套件範圍的細粒度權杖。具備寫入權限的細粒度權杖**最長效期上限為 90 天**，且**預設強制啟用 2FA**。
4. **OIDC 信任發布（Trusted Publishing，CI/CD 首選）：** 如果你透過 **CI/CD**（持續整合／持續交付）工具如 **GitHub Actions**、**GitLab CI/CD** 或 **CircleCI** 自動發布，建議直接設定**信任發布**。你完全不需要在儲存庫秘密變數裡存放任何長期權杖，CI 執行器會在每次發布時直接透過短效 OIDC 權杖向 npm 證明身分。

---

## 第三部分：動手建立並發布你的第一個 npm 套件

現在讓我們建立一個簡潔、現代化的 ES Module（ESM）套件 `hello-greet`，完整走過從空資料夾到正式上線 `npmjs.com` 的每一步。

### 步驟 1：了解套件命名規則

建立專案之前，先搞清楚兩種命名方式：

- **無作用域套件（Unscoped）**（例如 `hello-greet`）：所有人共用 `npmjs.com` 上同一個全域命名空間（共用的不重複名稱池），簡短常見的名字多半已被註冊。
- **有作用域套件（Scoped）**（例如 `@your-username/hello-greet`）：隸屬於你的個人使用者名稱（或組織）底下，不會與他人撞名。**注意：** 在公開登錄庫上，有作用域套件執行 `npm publish` 時**預設視為私有套件**——首次免費公開發布時，必須加上 `--access public` 參數。

完整的命名限制（僅限小寫、不可用點或底線開頭、須符合網址安全字元、上限 214 字元）可參考 [Package name guidelines | npm Docs](https://docs.npmjs.com/package-name-guidelines)。

### 步驟 2：初始化專案資料夾

建立新資料夾，並在你的作用域底下初始化 `package.json`（請將 `your-username` 換成你自己的小寫 npm 使用者名稱）：

```bash
mkdir hello-greet && cd hello-greet
npm init --scope=@your-username
```

依照提示回答問題（也可以直接按 Enter 採用預設值，接下來我們會整理一份完整的 `package.json`）。

### 步驟 3：撰寫模組、中繼資料、README 與授權檔

第一個套件保持精簡清楚最重要。你只需要準備這四個檔案：

#### `index.js` — 最小可運作的 ESM 模組

```js
export function greet(name = "world") {
  const cleaned = String(name).trim() || "world";
  return `Hello, ${cleaned}! Welcome to npm.`;
}
```

#### `package.json` — 完整且對初學者友善的設定

```json
{
  "name": "@your-username/hello-greet",
  "version": "1.0.0",
  "description": "A tiny beginner-friendly greeting helper published to npm.",
  "type": "module",
  "exports": "./index.js",
  "main": "./index.js",
  "files": [
    "index.js",
    "README.md",
    "LICENSE"
  ],
  "scripts": {
    "test": "node -e \"import('./index.js').then(m => { if (!m.greet('Ada').includes('Ada')) process.exit(1); console.log(m.greet('Ada')); })\""
  },
  "keywords": [
    "greeting",
    "hello",
    "beginner",
    "esm"
  ],
  "author": "Your Name <public-email@example.com>",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "git+https://github.com/your-username/hello-greet.git"
  }
}
```

幾個特別值得記住的欄位：

- **`type: "module"`**：告訴 Node.js 將 `.js` 檔案視為標準 ES Modules（使用 `import` / `export`）。
- **`exports` 與 `main`**：定義使用者執行 `import { greet } from "@your-username/hello-greet"` 時的正式進入點。
- **`files`**：作為上傳到 npm 的**白名單**，避免不小心把本地筆記、測試暫存檔或 `.env` 機密一起打包上傳。

#### `README.md` — 簡潔的使用說明

````markdown
# @your-username/hello-greet

A tiny greeting helper built as a first npm package.

## Install

```bash
npm install @your-username/hello-greet
```

## Usage

```js
import { greet } from "@your-username/hello-greet";

console.log(greet("Ada"));
// Hello, Ada! Welcome to npm.
```
````

#### `LICENSE` — 標準 MIT 授權條款（寬鬆開源授權，保留著作權聲明即可自由重用）

```text
MIT License

Copyright (c) 2026 Your Name

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 步驟 4：發布前的本地預覽與安全測試

千萬不要盲目直接發布。先執行簡易測試，再用 `npm pack --dry-run` 預覽實際會打包進壓縮檔（tarball，`.tgz` 格式）的檔案清單，也可以用 `npm link` 在另一個測試資料夾模擬安裝：

```bash
# 1. 執行測試腳本
npm test

# 2. 不實際上傳，先預覽會被打包進套件的檔案
npm pack --dry-run

# 3. 連結到全域，方便在其他資料夾進行本地測試
npm link
```

仔細確認 `npm pack --dry-run` 的輸出內容，應該只包含 `package.json`、`index.js`、`README.md` 與 `LICENSE`，沒有多餘的機密或暫存檔。接著到另一個目錄模擬引用：

```bash
mkdir ../test-hello && cd ../test-hello
npm init -y
npm link @your-username/hello-greet
node --input-type=module -e "import { greet } from '@your-username/hello-greet'; console.log(greet('npm'));"
```

測試完成後，切回你的套件資料夾（`cd ../hello-greet`）。

### 步驟 5：登入並正式發布

接著透過短效工作階段權杖登入、確認身分並執行發布：

```bash
npm login
npm whoami
npm publish --access public
```

- **有作用域套件**（`@your-username/hello-greet`）：首次公開發布必須加上 `--access public`（否則 npm 會以為你要發布付費私有套件）。
- **無作用域套件**（`hello-greet`）：直接執行 `npm publish` 即可。

成功之後，打開瀏覽器造訪 `https://www.npmjs.com/package/@your-username/hello-greet`，就能看到你剛上線的第一個套件了！

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-first-publish-flow.zh-hant.svg" alt="發布第一個 npm 套件的 6 步驟流程圖：初始化、撰寫模組、dry-run 與 link 測試、登入驗證、公開發布、更新版本或升級為 OIDC 信任發布" width="960" height="440" loading="lazy" />
  <figcaption>圖 4 — 發布第一個 <code>npm</code> 套件的 6 步驟完整流程，以及推薦用於 CI/CD 自動化的 OIDC 信任發布升級路徑。來源：<a href="https://docs.npmjs.com/creating-and-publishing-scoped-public-packages" target="_blank" rel="noopener noreferrer">Creating and publishing scoped public packages | npm Docs</a>。</figcaption>
</figure>

### 步驟 6：使用 `npm version` 發布新版本

之後只要修復 bug 或新增功能，都必須先遞增版本號——npm 絕不允許覆寫已經發布過的 `name@version`：

```bash
# 錯誤修復：1.0.0 -> 1.0.1
npm version patch

# 向下相容的新功能：1.0.1 -> 1.1.0
npm version minor

# 破壞性變更：1.1.0 -> 2.0.0
npm version major

# 發布新版本
npm publish
```

*（有作用域套件在首次以公開方式發布後，後續再執行 `npm publish` 會自動維持公開狀態。）*

### 取消發布（Unpublish）規定與 `npm deprecate`

不小心發布了有問題的版本嗎？在嘗試刪除之前，先看清楚 npm 嚴格的取消發布政策：

- **發布後 72 小時內：** 只要沒有其他套件依賴它，通常可以取消發布。
- **超過 72 小時後：** 必須**同時滿足**所有條件才允許取消發布：登錄庫內無其他套件依賴它、**過去一週下載量少於 300 次**，且**僅有單一擁有者／維護者**。
- **永久性限制：** 若取消發布整個套件，該**套件名稱會被鎖定 24 小時**；而且任何已刪除的特定 `name@version` **版本號永久無法再次使用**。
- **優先改用 `npm deprecate`：** 若要標記有問題或已停更的版本，棄用（deprecate）會安全許多——它不會弄壞既有使用者的建置，又能在使用者執行 `npm install` 時跳出明確提醒：

```bash
npm deprecate @your-username/hello-greet@1.0.0 "Fixed a bug in 1.0.1; please upgrade."
```

---

## 初學者發布前快速檢查清單

- [ ] 已安裝 Node.js LTS（`node -v` 與 `npm -v` 皆能正常輸出版本）。
- [ ] 已於 `npmjs.com/signup` 完成註冊並通過電子郵件驗證。
- [ ] 已啟用 2FA（通行金鑰／安全金鑰或 TOTP）並妥善保存復原碼。
- [ ] `package.json` 已設定 `files`、`license`、`type: "module"` 與 `exports`。
- [ ] `npm pack --dry-run` 確認只打包了預期的檔案，未夾帶任何機密。
- [ ] 有作用域套件首次發布時已加上 `npm publish --access public`。
- [ ] 未來的 CI/CD 自動發布規劃採用 **OIDC 信任發布**，取代長期權杖。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a> · <a href="https://docs.npmjs.com/downloading-and-installing-node-js-and-npm" target="_blank" rel="noopener noreferrer">Downloading and installing Node.js and npm | npm Docs</a> · <a href="https://docs.npmjs.com/creating-a-new-npm-user-account" target="_blank" rel="noopener noreferrer">Creating a new user account on the public registry | npm Docs</a> · <a href="https://docs.npmjs.com/configuring-two-factor-authentication" target="_blank" rel="noopener noreferrer">Configuring two-factor authentication | npm Docs</a> · <a href="https://docs.npmjs.com/creating-and-viewing-access-tokens" target="_blank" rel="noopener noreferrer">Creating and viewing access tokens | npm Docs</a> · <a href="https://docs.npmjs.com/trusted-publishers" target="_blank" rel="noopener noreferrer">Trusted publishing for npm packages | npm Docs</a> · <a href="https://docs.npmjs.com/package-name-guidelines" target="_blank" rel="noopener noreferrer">Package name guidelines | npm Docs</a> · <a href="https://docs.npmjs.com/creating-and-publishing-scoped-public-packages" target="_blank" rel="noopener noreferrer">Creating and publishing scoped public packages | npm Docs</a> · <a href="https://docs.npmjs.com/about-semantic-versioning" target="_blank" rel="noopener noreferrer">About semantic versioning | npm Docs</a> · <a href="https://docs.npmjs.com/policies/unpublish" target="_blank" rel="noopener noreferrer">npm Unpublish Policy | npm Docs</a> · <a href="https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions" target="_blank" rel="noopener noreferrer">Deprecating and undeprecating packages or package versions | npm Docs</a> · <a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a> · <a href="https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/" target="_blank" rel="noopener noreferrer">npm classic tokens revoked, session-based auth and CLI token management now available - GitHub Changelog</a></p>
