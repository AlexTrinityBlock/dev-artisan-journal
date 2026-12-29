---
title: "Opengrep（LGPL-2.1）深度解析：純 OCaml 5 多核 SAST、跨檔案污點分析與後 Semgrep 生態"
description: "深入解析 Opengrep v2.2.0（LGPL-2.1）：源自 Semgrep CE v1.100.0 的純淨分支、v2.0.0 徹底移除 Python 轉為 OCaml 5 多核原生二進位檔、--enable-interfile 跨檔案污點分析、CLI 與 Agent Skill 工作流，以及 Endor Labs 效能基準實測。"
pubDate: 2026-12-29T06:30:00+01:00
category: "Security"
tags: ["Opengrep", "SAST", "AppSec", "SARIF", "Static Analysis", "Open Source"]
keywords: ["Opengrep", "Opengrep v2.2.0", "Opengrep SAST", "Semgrep 分支", "LGPL-2.1 SAST", "OCaml 5 多核", "跨檔案污點分析", "interfile taint analysis", "--enable-interfile", "SARIF 輸出", "AppSec 應用程式安全", "Endor Labs 基準測試", "Opengrep SKILL.md", "靜態程式碼分析"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Opengrep LGPL-2.1 開源 SAST 引擎封面圖：結合 Opengrep 官方標誌與跨檔案靜態分析架構"
---

# Opengrep（LGPL-2.1）深度解析：純 OCaml 5 多核 SAST、跨檔案污點分析與後 Semgrep 生態

**Opengrep** 是一款採用 **LGPL-2.1**（Lesser General Public License v2.1，寬鬆著佐權開源授權）的開源靜態應用程式安全測試（SAST）引擎，源於 2024 年 12 月 Semgrep 導入 Semgrep Rules License v1.0 之後，社群從 **Semgrep CE（Community Edition，社群版）v1.100.0** 建立的純淨分支（clean fork）。如果說 `grep` 像按下 **Ctrl+F** 逐行搜尋純文字，SAST 引擎就更像是在讀懂句子的**文法結構圖**（抽象語法樹，AST），因此不會把無害的註解或變數名稱誤認成真正危險的指令。隨著 **v2.0.0**（2026 年 11 月 13 日）與 **v2.2.0**（2026 年 12 月 16 日）相繼發布，Opengrep 完成了兩項關鍵架構突破：**徹底移除 Python 包裝層（`#827`）**，改以 **OCaml 5（編譯型強型別函數式語言）多核**編譯出獨立且經 **Cosign 簽章**的原生二進位檔；同時正式開放 **`--enable-interfile` 跨檔案污點分析（`#779`）**，並在 **37 種具名語言加上 Generic 模式**下完整相容既有的 Semgrep YAML（人類可讀的設定格式）規則。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://www.opengrep.dev/" target="_blank" rel="noopener noreferrer">Opengrep Official Site</a> · <a href="https://www.opengrep.dev/about.html" target="_blank" rel="noopener noreferrer">About Opengrep</a> · <a href="https://www.opengrep.dev/examples.html" target="_blank" rel="noopener noreferrer">Opengrep Examples</a> · <a href="https://www.opengrep.dev/docs/index.html" target="_blank" rel="noopener noreferrer">Opengrep Documentation</a> · <a href="https://github.com/opengrep/opengrep" target="_blank" rel="noopener noreferrer">opengrep/opengrep (GitHub)</a> · <a href="https://github.com/opengrep/opengrep/releases/tag/v2.2.0" target="_blank" rel="noopener noreferrer">Opengrep v2.2.0 Release</a> · <a href="https://github.com/opengrep/opengrep/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">Opengrep v2.0.0 Release</a> · <a href="https://github.com/opengrep/opengrep/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Opengrep LICENSE (LGPL-2.1)</a> · <a href="https://github.com/opengrep/skills" target="_blank" rel="noopener noreferrer">opengrep/skills (GitHub)</a> · <a href="https://github.com/opengrep/skills/blob/main/skills/opengrep/SKILL.md" target="_blank" rel="noopener noreferrer">Opengrep SKILL.md</a> · <a href="https://github.com/opengrep/opengrep-playground" target="_blank" rel="noopener noreferrer">opengrep/opengrep-playground</a> · <a href="https://github.com/opengrep/opengrep-rules" target="_blank" rel="noopener noreferrer">opengrep/opengrep-rules</a> · <a href="https://www.aikido.dev/blog/opengrep-sast-one-year" target="_blank" rel="noopener noreferrer">One Year of Opengrep: How an Open-Source Fork Became a Real SAST Engine</a></p>

<figure class="mfig"><div style="background:#0e1116;border-radius:6px;padding:24px 32px;display:flex;align-items:center;justify-content:center;"><img src="/images/opengrep-sast/official-opengrep-logo-dark.svg" alt="Opengrep 官方深色字標" width="420" height="72" loading="lazy" /></div><figcaption>Opengrep 聯盟官方深色字標（LGPL-2.1 開源 SAST 引擎）。</figcaption></figure>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30 秒重點總覽 // OPENGREP v2.2.0 (LGPL-2.1)</span>
    <p class="mfig-lead-kicker">社群共同治理的 Semgrep CE 接班引擎：徹底移除 Python、加入原生跨檔案污點追蹤，並提供簽章過的 OCaml 5 多核原生執行檔。</p>
    <h3 class="mfig-lead-title">定義 2026 年底 Opengrep 的三大架構轉折。</h3>
    <p class="mfig-lead-sub">零 Python 原生執行期、可選啟用的跨檔案污點分析，以及多廠商共同維護的 LGPL-2.1 治理模式。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">01 / 純 OCAML 5</div>
      <h4>徹底移除 Python (#827)</h4>
      <p>自 v2.0.0 起發布自包含、經 Cosign 簽章的 OCaml 5 多核原生二進位檔，不再依賴 pip 或 Python 執行期。</p>
      <div class="mfig-meta">V2.2.0 · 2026-12-16</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.6 8.6 15.4 15.4"/><circle cx="18" cy="6" r="3"/><path d="M15 6H9"/></svg></div>
      <div class="mfig-tag">02 / 跨檔案污點分析</div>
      <h4>跨模組資料流追蹤 (#779)</h4>
      <p>透過 --enable-interfile 跨越檔案邊界追蹤未受信任輸入，並以 --dataflow-traces 輸出樹狀資料流路徑。</p>
      <div class="mfig-meta">37 種語言 + GENERIC</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></div>
      <div class="mfig-tag">03 / 開放聯盟治理</div>
      <h4>LGPL-2.1 多廠商贊助</h4>
      <p>由 Aikido Security、Amplify Security、Endor Labs、Kodem、Orca Security 等夥伴支持，持續維護引擎與 YAML 規則相容性。</p>
      <div class="mfig-meta">相容 SEMGREP YAML</div>
    </div>
  </div>
</section>

---

## 1. 起源背景：為何 Opengrep 要分支自 Semgrep CE？

催生 Opengrep 的核心原因是授權變更，而非語法分歧。可以把開源專案想像成一本大家都能自由取用分享的**公開食譜書**；而在 **2024 年 12 月 13 日**，Semgrep 推出的 **Semgrep Rules License v1.0**，就好比**連鎖餐廳突然更改商用菜單的使用規則**，限制商業資安廠商與下游工具如何再散布並執行 Semgrep 編寫的規則。僅僅一天之後的 **2024 年 12 月 14 日**，維護者便從 **Semgrep CE v1.100.0** 建立純淨分支，保留引擎本身的 **LGPL-2.1** 授權，並於 **2025 年 1 月 23 日**正式宣布啟動 **Opengrep**。

不同於由單一商業公司主導的專案，Opengrep 由列於 [`opengrep.dev`](https://www.opengrep.dev/about.html) 的多廠商聯盟共同推動，包括 **Aikido Security**、**Amplify Security**、**Endor Labs**、**Kodem** 與 **Orca Security** 等贊助商（以及其他生態夥伴）。這種多方治理模式不僅能避免核心引擎遭到單方面重新授權，也能集中工程資源投入過去僅限商業版提供的進階能力——特別是跨檔案污點追蹤與多核執行效能。

---

## 2. v2.0.0–v2.2.0 里程碑：純 OCaml 5 與跨檔案污點分析

在誕生第一年，Opengrep 仍沿用 Semgrep 的雙執行期架構：由 Python CLI 包裝層去驅動 OCaml 分析核心（`semgrep-core`）。**2026 年 11 月 13 日**，[**Opengrep v2.0.0**](https://github.com/opengrep/opengrep/releases/tag/v2.0.0) 終結了這項歷史包袱，隨後於 **2026 年 12 月 16 日**推出當前穩定版 [**v2.2.0**](https://github.com/opengrep/opengrep/releases/tag/v2.2.0)：

- **徹底移除 Python（`#827`）：** CLI（命令列介面）、規則載入器、輸出格式化器與 LSP（語言伺服器協定，提供編輯器即時診斷）伺服器現已全部整合進單一**純 OCaml 5 多核**原生二進位檔。它就像一只**拎著就能上工的自包含工具箱**，不必再先準備額外的變壓器或 Python 直譯器。每個發布產物都是經 **Cosign（Sigstore 密碼學簽章工具）簽章**的執行檔——猶如**防竄改的原廠封條**，證明工具在運送途中未被掉包——讓團隊徹底告別 CI（持續整合）容器內的 `pip`（Python 套件安裝工具）、虛擬環境與 Python 版本衝突。
- **跨檔案（Interfile）污點分析（`#779`）：** Opengrep 現在能跨越 `import` 與輔助函式庫追蹤受污染的資料來源，不再於單一檔案邊界重置污點狀態。用日常比喻來說，**污點分析**就像從進貨碼頭（`source`）一路盯著可疑食材，確認它下鍋（`sink`）前有沒有先洗乾淨（`sanitizer`）。需特別注意的是，跨檔案分析採**手動啟用（opt-in）**——僅在 YAML 規則裡寫上 `interfile: true` 並不會自動啟用引擎，執行時必須加上 **`--enable-interfile`**。

<figure class="mfig"><img src="/images/opengrep-sast/fig01-opengrep-architecture.svg" alt="Opengrep v2.2.0 純 OCaml 5 多核架構圖，展示 CLI 輸入、規則載入器、AST 解析器、程序內／檔案內／跨檔案分析器與 SARIF/LSP/autofix 輸出" width="960" height="440" loading="lazy" /><figcaption>移除 Python（#827）後的 Opengrep v2.2.0 架構：單一經 Cosign 簽章的 OCaml 5 多核原生二進位檔統一負責規則載入、AST 解析、污點資料流分析與結果輸出。</figcaption></figure>

---

## 3. 核心靜態分析能力

Opengrep 致力成為既有 Semgrep YAML 規則庫的無縫替代引擎，同時在 **37 種具名程式語言加上 Generic 回退模式**中提供進階語意分析精度。

| 能力項目 | 技術作用 | 關鍵旗標／機制 |
| :--- | :--- | :--- |
| **Semgrep YAML 規則相容** | 直接執行既有 Semgrep 規則語法與社群規則庫（`opengrep-rules`） | `--config p/default` 或本地 `.yml` |
| **語意與型別感知比對** | 基於 AST 模式與型別推論進行比對，避免脆弱的正則表達式 | `-e '<pattern>'` / `-l <lang>` |
| **常數與符號傳播** | 比對前自動解析變數別名、字串賦值與常數表達式 | 核心引擎預設啟用 |
| **欄位敏感污點分析** | 像只標記水果籃裡那顆髒蘋果（`obj.user_input`），不會連旁邊乾淨的柳丁（`obj.static_config`）一起丟掉 | `mode: taint` 規則 |
| **高階函式與 Lambda 支援** | 跨越閉包、`map/filter` 鏈與匿名函式傳遞污點與回呼 | 內建於污點分析引擎 |
| **跨檔案污點分析** | 跨 `import` 與輔助模組追蹤未受信任資料（`#779`） | `--enable-interfile` + 規則標記 |
| **樹狀資料流追蹤** | 印出從 Source 到 Sink 的完整傳遞路徑，加速資安人員分流 | `--dataflow-traces` |
| **自動修復與乾跑預覽** | 套用規則定義的修補程式，或於修改檔案前先預覽差異 | `--autofix --dryrun` |
| **編輯器整合（LSP）** | 於 VS Code、Neovim 與 JetBrains 內提供即時安全診斷 | `opengrep lsp` |
| **CI 與 PR（拉取請求）差異掃描** | 相對於基準 git commit，僅回報新引入的安全發現 | `opengrep ci --baseline-commit` |

### 視覺化污點範圍：單函式 vs. 跨檔案

多數免費 SAST 工具只停留在單函式（intraprocedural）或單檔案（interprocedural）分析。把**污點分析**（`source` → `sanitizer` → `sink`）想像成追蹤一項可疑食材：從進貨碼頭進來、經過清洗站，最後是否落入湯鍋。單函式分析只盯著**一個流理台**，單檔案（intrafile）分析看的是**整間餐廳廚房**；但在現代 Web 應用中，HTTP 路由處理器通常位於 `src/server.js`，而執行 shell 或 SQL 的輔助函式位於 `src/utils.js`，必須仰賴**跨檔案（interfile）污點分析**跨越**兩棟不同建築（檔案）**追蹤配送流程，否則單檔案掃描會完全漏報這類漏洞。

<figure class="mfig"><img src="/images/opengrep-sast/fig02-taint-analysis-scopes.svg" alt="比較單函式、單檔案程序間與 Opengrep 跨檔案污點分析範圍的架構圖" width="960" height="420" loading="lazy" /><figcaption>污點分析範圍比較：程序內（單函式）、程序間（單檔案），以及 Opengrep 跨模組的跨檔案模式（#779，須加上 --enable-interfile）。</figcaption></figure>

以下官方截圖展示了 Opengrep 追蹤跨檔案命令注入漏洞的實際輸出——資料從 `src/server.js` 的未受信任請求流入，穿過 `src/utils.js` 的輔助包裝函式，最終抵達危險的執行點（sink）。

<figure class="mfig"><img src="/images/opengrep-sast/official-interfile-screenshot.avif" alt="Opengrep 跨檔案命令注入追蹤截圖，展示資料從 src/server.js 流經 src/utils.js" width="1200" height="683" loading="lazy" /><figcaption>Opengrep 跨檔案命令注入追蹤：從 <code>src/server.js</code> 經由 <code>src/utils.js</code>，來源：<a href="https://github.com/opengrep/opengrep" target="_blank" rel="noopener noreferrer">opengrep/opengrep</a>。</figcaption></figure>

---

## 4. 官方 CLI 安裝、掃描與 Agent Skill 工作流

由於 v2.x 提供獨立原生執行檔，安裝 Opengrep 只需一行指令，無須任何 Python 工具鏈。

### 安裝原生二進位檔

```bash
# Linux / macOS（官方安裝腳本）
curl -fsSL https://raw.githubusercontent.com/opengrep/opengrep/main/install.sh | bash

# Windows PowerShell
irm https://raw.githubusercontent.com/opengrep/opengrep/main/install.ps1 | iex
```

### 安裝官方 Agent Skill

針對 AI 編碼代理（Claude Code、Cursor、Codex 等相容執行環境），Opengrep 維護了官方 Skill 倉庫——教導 AI 代理正確呼叫工具的結構化指令包（[`opengrep/skills`](https://github.com/opengrep/skills) · [`SKILL.md`](https://github.com/opengrep/skills/blob/main/skills/opengrep/SKILL.md)）：

```bash
npx skills add opengrep/skills
```

### 常用 CLI 指令範例

```bash
# 標準掃描並輸出 SARIF，供 GitHub Code Scanning 或 CI 管線匯入
opengrep scan --config p/default --sarif -o results.sarif .

# 啟用跨檔案（interfile）污點分析與完整資料流追蹤
opengrep scan --config ./rules --enable-interfile --dataflow-traces .

# 免寫 YAML 的即時語意搜尋
opengrep scan -l python -e 'eval($X)' .

# 修改檔案前安全預覽自動修復差異
opengrep scan --config ./rules --autofix --dryrun .

# 針對主分支執行 PR / CI 差異掃描
opengrep ci --baseline-commit origin/main

# 啟動內建 Language Server Protocol (LSP) 伺服器
opengrep lsp
```

使用 `--sarif -o results.sarif` 時，Opengrep 會輸出標準的 **SARIF v2.1.0**（靜態分析結果交換格式，Static Analysis Results Interchange Format）報告——就像一份**各醫院與儀表板都看得懂的通用檢驗報告單**，無論是哪一台儀器跑出的結果都能直接匯入 GitHub Advanced Security、GitLab SAST、DefectDojo 或自建 PR 註解管線。同時它會為每個問題附上**指紋（fingerprints）**——就像永久身份指紋一樣，就算上方程式碼增刪改行號，也不會把同一個舊警告誤認成全新陌生人。關於 SARIF 的結構、指紋與 `codeFlows` 設計，可延伸閱讀站內姊妹篇：[SARIF v2.1.0 深度解析：靜態分析漏洞報告的標準交換格式](/zh-hant/blog/2026/12-sarif-format/)。

---

## 5. 效能基準實測：已公開數據與尚未發布的邊界

目前最常被引用的第三方效能比較來自 **Endor Labs**，實測 **Opengrep 1.2.2 對比 Semgrep 1.122.0** 在真實倉庫與規則集上的執行速度：

- **平均加速倍率：** 比 Semgrep 快 **3.15x**
- **中位數加速倍率：** **3.22x**
- **實測區間：** **1.07x 至 4.14x**
- **主要來源：** 最佳化的規則載入流程，大幅降低比對開始前的啟動與序列化開銷——這好比**翻開操作手冊的速度變快了**，並不直接等同於讀完一整本厚重小說每一頁的實際速度。

<figure class="mfig"><img src="/images/opengrep-sast/fig03-endor-benchmark-chart.svg" alt="Endor Labs 效能基準圖表：Opengrep 1.2.2 相較 Semgrep 1.122.0 平均快 3.15x、中位數 3.22x、區間 1.07x 至 4.14x" width="960" height="380" loading="lazy" /><figcaption>Endor Labs 加速基準測試（Opengrep 1.2.2 vs. Semgrep 1.122.0）：平均 3.15x、中位數 3.22x、區間 1.07x–4.14x。注意：官方目前尚未發布 v2.x 跨檔案或 OWASP Benchmark 對照表。</figcaption></figure>

> **v2.x 基準透明度說明：** 截至 **v2.2.0（2026 年 12 月）**，Opengrep 官方**尚未發布 v2.x 跨檔案效能基準表或 OWASP Benchmark（開放全球應用程式安全計畫的標準 SAST 準確度測試集）分數對照表**。切勿直接將 1.2.2 的規則載入加速倍率線性外推至大型單體倉庫（monorepo）的 `--enable-interfile` 掃描；導入前仍應在自有目標程式碼庫上實測。

同時也建議留意官方 [`SKILL.md`](https://github.com/opengrep/skills/blob/main/skills/opengrep/SKILL.md) 的實務提醒：**針對單純的字面文字搜尋，`grep` 或 `ripgrep`（以 Rust 撰寫的高速純文字搜尋工具）速度比 Opengrep 快 10–100 倍**，因為純文字 Ctrl+F 搜尋不需要把每個檔案都解析成完整文法結構圖（AST）並執行語意傳播。請將 Opengrep 留給正則表達式難以勝任的結構化、型別感知與污點資料流查詢。

---

## 6. 五大常見迷思澄清

| 常見迷思 | 事實真相（以 Opengrep v2.2.0 為準） |
| :--- | :--- |
| **「Opengrep 仍需要安裝 Python 與 pip。」** | **v2.x 已非如此。** **v2.0.0（`#827`）** 已徹底移除 Python，直接發布自包含且經 Cosign 簽章的 OCaml 5 多核原生二進位檔。 |
| **「Opengrep 只支援單檔案掃描。」** | **錯誤。** **v2.0.0（`#779`）** 已導入跨檔案（interfile）污點分析，可跨模組邊界追蹤資料流。 |
| **「只在 YAML 規則裡寫 `interfile: true` 就夠了。」** | **錯誤。** 跨檔案引擎預設關閉，執行 CLI 時必須明確加上 **`--enable-interfile`** 才會啟動。 |
| **「LGPL-2.1 授權涵蓋 Semgrep 的 v1.0 規則。」** | **錯誤。** LGPL-2.1 僅涵蓋 **Opengrep 引擎**與社群 `opengrep-rules`；Semgrep 官方編寫的規則仍受其 **Rules License v1.0** 約束。 |
| **「Opengrep 速度比 Semgrep CE 慢。」** | **錯誤。** 在 Endor Labs 基準測試（Opengrep 1.2.2 vs. Semgrep 1.122.0）中，Opengrep **平均快 3.15x**（中位數 3.22x，區間 1.07x–4.14x）。 |

---

## 7. 快速選型指南：何時該選擇 Opengrep？

- **無授權顧慮的 CI SAST 替換：** 你已擁有既有 Semgrep YAML 規則，希望改用 LGPL-2.1 引擎、Cosign 簽章原生執行檔，並縮小 CI 容器體積。
- **需要開源跨檔案污點追蹤：** 團隊需要 `--enable-interfile` 資料流路徑（`--dataflow-traces`）與 SARIF 輸出，而不希望受限於商業版授權。
- **AI 輔助程式碼審查：** 希望透過 `npx skills add opengrep/skills` 讓 AI 代理執行具決定性的 AST 檢查，減少 LLM（大型語言模型）臆測與脆弱正則誤報。
- **何時改用其他工具：** 若只是搜尋字面字串（例如 `TODO` 或精確符號名），請用 `ripgrep`。若需要編譯型語言（如 C/C++/Java 位元組碼）的編譯器級全程式呼叫圖，則可將 Opengrep 與專用編譯器前端分析器搭配使用。

<p class="mfig-source-note"><span class="mfig-source-label">所有官方原文來源</span> <a href="https://www.opengrep.dev/" target="_blank" rel="noopener noreferrer">Opengrep Official Site</a> · <a href="https://www.opengrep.dev/about.html" target="_blank" rel="noopener noreferrer">About Opengrep</a> · <a href="https://www.opengrep.dev/examples.html" target="_blank" rel="noopener noreferrer">Opengrep Examples</a> · <a href="https://www.opengrep.dev/docs/index.html" target="_blank" rel="noopener noreferrer">Opengrep Documentation</a> · <a href="https://github.com/opengrep/opengrep" target="_blank" rel="noopener noreferrer">opengrep/opengrep (GitHub)</a> · <a href="https://github.com/opengrep/opengrep/releases/tag/v2.2.0" target="_blank" rel="noopener noreferrer">Opengrep v2.2.0 Release</a> · <a href="https://github.com/opengrep/opengrep/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">Opengrep v2.0.0 Release</a> · <a href="https://github.com/opengrep/opengrep/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Opengrep LICENSE (LGPL-2.1)</a> · <a href="https://github.com/opengrep/skills" target="_blank" rel="noopener noreferrer">opengrep/skills (GitHub)</a> · <a href="https://github.com/opengrep/skills/blob/main/skills/opengrep/SKILL.md" target="_blank" rel="noopener noreferrer">Opengrep SKILL.md</a> · <a href="https://github.com/opengrep/opengrep-playground" target="_blank" rel="noopener noreferrer">opengrep/opengrep-playground</a> · <a href="https://github.com/opengrep/opengrep-rules" target="_blank" rel="noopener noreferrer">opengrep/opengrep-rules</a> · <a href="https://www.aikido.dev/blog/opengrep-sast-one-year" target="_blank" rel="noopener noreferrer">One Year of Opengrep: How an Open-Source Fork Became a Real SAST Engine</a> · <a href="/zh-hant/blog/2026/12-sarif-format/">站內延伸閱讀：SARIF v2.1.0 標準格式解析</a></p>
