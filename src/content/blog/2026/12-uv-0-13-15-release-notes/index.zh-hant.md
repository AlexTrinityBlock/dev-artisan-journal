---
title: "uv 0.13.15 發布解析：託管 CPython 3.14.11 與 3.15.3、弱 ETag 快取重驗證，以及精準限縮的信任發佈"
description: "深入解析 Astral 於 2026-12-12 發布的 uv 0.13.15：新增 CPython 3.14.11 與 3.15.3、PyPy 3.12.15 build 8.1.1、整合單一 OpenSSL 與 pip 26.3.1 的託管建置、macOS 更長安裝路徑支援、uv publish 嚴格限縮 --allow-insecure-host，以及弱 ETag 快取與斷點續傳的安全邊界。"
pubDate: 2026-12-13T13:20:00+01:00
category: "Python"
tags: ["uv", "Python", "CPython", "PyPy", "HTTP Caching", "Trusted Publishing", "Release Notes"]
keywords: ["uv 0.13.15", "astral-sh/uv", "CPython 3.14.11", "CPython 3.15.3", "PyPy 3.12.15 8.1.1", "pip 26.3.1", "OpenSSL", "weak ETag", "uv publish", "allow-insecure-host"]
featured: false
author: "Alex.Hsiao"
readTime: "閱讀時間約 9 分鐘"
cardImage: ./cover.webp
cardImageAlt: "uv 0.13.15 發布解析專題封面，呈現 CPython 3.14.11 與 3.15.3 建置更新、弱 ETag HTTP 快取重驗證與 uv publish 安全邊界強化"
---

# uv 0.13.15 發布解析：託管 CPython 3.14.11 與 3.15.3、弱 ETag 快取重驗證，以及精準限縮的信任發佈

於 **2026 年 12 月 12 日** 正式發布的 **`uv` 0.13.15**——Astral 以 Rust 打造的高速 Python 套件與專案管理工具（**`uv`**，旨在以單一執行檔取代 `pip`、`pip-tools`、`pipx`、`poetry` 與 `pyenv`）——帶來了一組聚焦於託管 Python 工具鏈的升級，以及三項關鍵的正確性與安全性修復。緊接著在 `0.13.14` 引入 `pypi-attestations` 發佈證明功能之後，`0.13.15` 新增了 **CPython 3.14.11** 與 **3.15.3**、將 **PyPy 3.12.15** 更新至 **build 8.1.1**、在託管 **CPython 3.11–3.16** 建置中統一採用單一 **OpenSSL** 並升級 **pip 26.3.1**、放寬 **macOS** 安裝路徑長度限制、在 `uv publish` 中嚴格將 `--allow-insecure-host` 限縮至比對相符的主機，並釐清 **弱 ETag** 在 HTTP 快取重驗證與 **Wheel** 斷點續傳之間的語意邊界。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a> · <a href="https://github.com/astral-sh/uv/releases" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a> · <a href="https://github.com/astral-sh/uv" target="_blank" rel="noopener noreferrer">astral-sh/uv Repository</a></p>

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/uv-official-banner.avif" alt="Astral 官方 uv 專案橫幅，代表以 Rust 編寫的高速 Python 套件與專案管理器" loading="lazy" />
  <figcaption>圖 1 — Astral 官方 <code>uv</code> 專案視覺。<code>0.13.15</code> 版本於 2026-12-12 發布，涵蓋託管 Python 建置更新與 HTTP／發佈安全性強化。來源：<a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a>。</figcaption>
</figure>

---

## 1. 白話名詞速查：掌握核心技術縮寫與概念

由於 `uv` 0.13.15 的改動橫跨 Python 執行時期封裝、macOS 動態連結路徑、HTTP 快取協定與持續整合與持續部署（**CI/CD**）信任發佈安全，以下先為文中出現的每個技術名詞提供白話說明：

| 術語／縮寫 | 在 `uv` 0.13.15 中的角色與白話解釋 |
| :--- | :--- |
| **`uv`** | Astral 使用 Rust 開發的整合式 Python 套件、虛擬環境與工具鏈管理器。 |
| **CPython 與 PyPy** | **CPython** 是以 C 語言實作的官方參考版 Python；**PyPy** 則是具備 **JIT**（Just-In-Time，即時編譯器）的替代實作，可在執行時期將熱點 Python 迴圈編譯為機器碼以加速運算。 |
| **OpenSSL** | 開源的密碼學與 **TLS**（Transport Layer Security，傳輸層安全協定）函式庫，支撐 Python 的 `ssl` 與 `hashlib` 模組。 |
| **`pip`（`26.3.1`）** | Python 傳統的套件安裝工具；託管 CPython 建置會內建 `pip`，讓仍需執行 `python -m pip` 的工具或腳本能正常運作。 |
| **Wheel（`.whl`）** | Python 標準的預編譯二進位套件格式（依 **PEP**〔Python Enhancement Proposal，Python 增強提案〕427 規範的 ZIP 封裝檔），安裝時無須從原始碼編譯 C 擴充模組。 |
| **ETag 與弱 ETag（`W/"..."`）** | HTTP **實體標籤**（Entity Tag，定義於 **RFC**〔Request for Comments，網際網路標準文件〕9110），用來標記快取資源的版本指紋。**強 ETag**（`"abc"`）保證位元組完全一致；**弱 ETag**（`W/"abc"`）僅代表語意等價，不保證每個位元組都相同。 |
| **HTTP `304` 與 `Range` 斷點續傳** | 透過 `If-None-Match` 驗證時，若伺服器回傳 **`304 Not Modified`**，`uv` 可直接重用快取。若中斷大型下載並送出 **`Range: bytes=<n>-`** 請求剩餘區段（`206 Partial Content`），則必須依賴強 ETag 才能安全拼接。 |
| **信任發佈（Trusted Publishing）與 OIDC** | 讓 CI/CD 工作流程不需保存長期 API 金鑰，改以短期 **OIDC**（OpenID Connect，開放身分認證）權杖將套件安全發佈至 **PyPI**（Python Package Index）。 |
| **發佈證明簽章（Attestation Signing）** | 在 `uv publish` 過程中對建置來源中繼資料（如 PEP 740、**Sigstore**〔一套用於驗證軟體構件的開源密碼學簽章服務與標準〕或 GitHub Artifact Attestations）進行密碼學簽章，證明套件是由哪個來源儲存庫與工作流程建置。 |
| **`--allow-insecure-host`** | `uv` 的命令列參數，允許針對指定主機使用明文 HTTP 或略過 TLS 憑證驗證（常見於企業內部私有鏡像站）。 |
| **`RPATH` 與 macOS 安裝路徑** | 在 macOS（`Mach-O` 執行檔格式）中，**`RPATH`**（Run-time Search Path，執行時期搜尋路徑）與動態函式庫載入標頭（`LC_ID_DYLIB`、`LC_LOAD_DYLIB`）儲存固定空間的路徑字串；較深的安裝目錄需要足夠的標頭預留空間才能安全改寫。 |

---

## 2. 託管 Python 工具鏈更新（`#23535`、`#23696`、`#23707`）

在 `uv` 0.13.15 的七項變更中，有四項專門更新透過 `uv python install` 取得的獨立可重定位 Python 發行版（`python-build-standalone`）。

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/python-builds-timeline.avif" alt="uv 0.13.15 託管 Python 工具鏈更新總覽，涵蓋 CPython 3.14.11、CPython 3.15.3、PyPy 3.12.15 build 8.1.1、單一 OpenSSL、pip 26.3.1 與 macOS 更長安裝路徑" loading="lazy" />
  <figcaption>圖 2 — <code>uv 0.13.15</code> 橫跨 CPython 3.11–3.16 與 PyPy 3.12.15 的託管 Python 發行版更新總覽。來源：<a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a>。</figcaption>
</figure>

### 執行時期更新一覽表

| 項目 | `0.13.15` 涵蓋版本／範圍 | Pull Request（PR，拉取請求） | 實務影響 |
| :--- | :--- | :--- | :--- |
| **新增 CPython 版本** | **CPython 3.14.11** 與 **CPython 3.15.3** | [`#23535`](https://github.com/astral-sh/uv/pull/23535) | 可直接透過 `uv python install` 取得上游最新的 3.14 與 3.15 修補版本。 |
| **PyPy 建置更新** | **PyPy 3.12.15** 更新至 **build 8.1.1** | [`#23535`](https://github.com/astral-sh/uv/pull/23535) | 同步最新託管 PyPy 3.12 工具鏈的封裝與執行時期修正。 |
| **單一 OpenSSL 與 `pip`** | **CPython 3.11–3.16**（Linux 與 macOS）內建 **pip 26.3.1** 並僅使用**單一 OpenSSL** | [`#23696`](https://github.com/astral-sh/uv/pull/23696) | 延續 `0.13.12`（`#23494`）升級 OpenSSL 3.5.10 的基礎，消除重複的 OpenSSL 複本並更新內建 `pip`。 |
| **macOS 路徑長度支援** | 支援 **macOS** 託管 CPython 使用**更長的安裝路徑** | [`#23707`](https://github.com/astral-sh/uv/pull/23707) | 避免在深層 CI 工作目錄、**Nix**（以深層儲存路徑著稱的宣告式套件管理器）環境或使用者目錄下改寫 `Mach-O` `RPATH`／安裝名稱時失敗。 |

### 為何單一 OpenSSL 與更長的 macOS 路徑很重要？

1. **Linux 與 macOS 統一採用單一 OpenSSL（`#23696`）**：過去部分託管建置可能在不同擴充模組間夾帶多份 OpenSSL 共享函式庫或靜態複本，不僅增加封裝體積，也容易引發符號衝突或憑證信任庫不一致。將 **CPython 3.11 至 3.16** 統一收斂為單一 OpenSSL 複本並搭配 **pip 26.3.1**，能讓 `ssl`、`hashlib` 與原生 Wheel 擁有一致的 TLS 行為。
2. **支援更長的 macOS 安裝路徑（`#23707`）**：在 macOS 上重定位預編譯的 CPython 時，工具鏈必須改寫 `Mach-O` 標頭內的動態函式庫路徑（`LC_ID_DYLIB` / `LC_LOAD_DYLIB`）。當 `uv` 安裝在層級很深的目錄下時，若標頭預留空間不足就會導致路徑改寫錯誤；此修復消除了 Apple Silicon 與 Intel macOS Runner 上的這類限制。

---

## 3. HTTP 快取與斷點續傳：弱 ETag 語意拆分（`#23695`）

`0.13.15` 中有兩項錯誤修復來自同一個 PR [`#23695`](https://github.com/astral-sh/uv/pull/23695)，精確解決了 HTTP 快取驗證與部分下載續傳之間的協定差異。

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/weak-etag-resume-flow.avif" alt="uv 0.13.15 決策流程圖，比較弱 ETag 用於 HTTP 304 快取重驗證與強 ETag 用於安全 Range 斷點續傳的差異" loading="lazy" />
  <figcaption>圖 3 — <code>uv 0.13.15</code>（<code>#23695</code>）如何將弱 ETag 的快取重驗證（允許 <code>304 Not Modified</code>）與中斷 Wheel 下載的斷點續傳（要求強且相符的 ETag 才可使用 <code>Range</code>）清楚拆分。來源：<a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a>。</figcaption>
</figure>

依照 **RFC 9110（HTTP 語意標準）**，許多**內容傳遞網路（CDN，Content Delivery Network）**與代理伺服器會回傳帶有 `W/` 前綴的**弱 ETag**（例如 `W/"5f8a-18c3"`）。弱 ETag 適合用於**快取重驗證**，但絕不能用於**位元組區段拼接**：

| 使用情境 | ETag 類型 | `uv 0.13.15`（`#23695`）行為 | 為何關鍵 |
| :--- | :--- | :--- | :--- |
| **快取重驗證**（`If-None-Match`） | **強 ETag** 或 **弱 ETag**（`W/"..."`） | 收到 `304 Not Modified` 時**直接重用快取**，不重新下載未變更的內容。 | 讓位於 CDN、反向代理或企業鏡像站後方的使用者也能享受快取加速，省下頻寬。 |
| **中斷的 Wheel 下載**（`Range: bytes=...`） | **強 ETag**（且未變更） | 從中斷的位元組偏移量**斷點續傳**（`206 Partial Content`）。 | 避免下載數百 MB 的大型 Wheel（如 PyTorch／**CUDA**〔NVIDIA 的 GPU 平行運算平台〕套件）時因短暫斷線而全部重來。 |
| **中斷的 Wheel 下載**（`Range: bytes=...`） | **弱 ETag**、**缺少**或**已變更** | **從頭重新下載**（不使用 `Range`）。 | 防止將兩份僅「語意相同」但位元組實質不同的回應拼接在一起，造成 `.whl` 壓縮檔靜默損毀。 |

簡單來說：`uv` 現在信任弱 ETag 告訴它「內容沒有實質變化，保留原本完整的快取」，但絕不會信任弱 ETag 去保證「新回應的第 10,485,760 個位元組與舊檔案完全一致」。

---

## 4. `uv publish` 嚴格限縮 `--allow-insecure-host` 作用範圍（`#23693`）

在 `uv` 0.13.14 中，Astral 透過 `pypi-attestations` 預覽功能（`#23422`–`#23431`、`#23428`）讓 `uv publish` 能在 **信任發佈（Trusted Publishing）** 期間自動產生並上傳 **PyPI 發佈證明（Publish Attestations）**。這套流程除了連線至目標套件索引站，還會與 OIDC 權杖簽發端點及證明簽章服務通訊。

在 [`#23693`](https://github.com/astral-sh/uv/pull/23693) 中，`0.13.15` 修補了一個安全邊界問題：

- **`0.13.15` 之前**：在 `uv publish` 中傳入 `--allow-insecure-host` 時，可能會在信任發佈與證明簽章的過程中影響到非目標主機的 TLS 驗證行為。
- **`0.13.15` 之後**：`uv publish` 只會對**明確比對相符的主機**套用 `--allow-insecure-host`，確保 OIDC 身分交換與證明簽章端點即使在發佈到自簽憑證的私有索引站時，依然強制執行完整的 TLS 憑證檢查。

---

## 5. 近期版本脈絡比較（`0.13.13` → `0.13.15`）

將 `0.13.15` 放回近期發布脈絡來看，可以清楚看見 Astral 在**發佈安全**、**代理與 CDN 相容性**以及**託管 Python 品質**上的連續演進：

| 版本 | 發布日期 | 核心重點 |
| :--- | :--- | :--- |
| **`0.13.13`** | `2026-12-04` | 新增 `wasm32-pyemscripten_2026_0`（在網頁瀏覽器中執行 Python 的 WebAssembly／Emscripten 目標平台，`#23504`）、支援 `UV_PROXY_INDEX` 環境變數（`#23463`），並防止索引站於信任發佈時要求 Sigstore 簽章憑證（`#23419`）。 |
| **`0.13.14`** | `2026-12-10` | 推出 `pypi-attestations` 預覽功能（`#23422`–`#23431`）、改善 `uv init`／`uv tool install` 提示訊息（`#23580`、`#23594`），並改善斷點續傳失敗時的伺服器錯誤顯示（`#23578`）。 |
| **`0.13.15`** | `2026-12-12` | 新增 **CPython 3.14.11 與 3.15.3**（`#23535`）、**PyPy 3.12.15 build 8.1.1**（`#23535`）、**pip 26.3.1 + 單一 OpenSSL**（`#23696`）、**macOS 更長路徑**（`#23707`）、**弱 ETag 重驗證與安全續傳**（`#23695`），以及 **限縮 `--allow-insecure-host`**（`#23693`）。 |

---

## 6. 升級與驗證 `uv 0.13.15`

若你是透過官方獨立安裝腳本安裝 `uv`，可直接原地升級：

```sh
uv self update
```

或者使用 Astral 官方提供的 shell 或 PowerShell 腳本安裝 `0.13.15`：

```sh
# macOS 與 Linux
curl --proto '=https' --tlsv1.2 -LsSf https://releases.astral.sh/github/uv/releases/download/0.13.15/uv-installer.sh | sh

# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -c "irm https://releases.astral.sh/github/uv/releases/download/0.13.15/uv-installer.ps1 | iex"
```

升級後即可安裝新的託管 Python 版本，並可透過官方隨附的 **SHA-256**（Secure Hash Algorithm 256-bit）校驗碼檔案（`sha256.sum`／`*.sha256`）或 GitHub CLI 驗證下載封裝檔的完整性與建置來源證明：

```sh
uv python install 3.14.11 3.15.3
gh attestation verify <downloaded-uv-archive> --repo astral-sh/uv
```

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a> · <a href="https://github.com/astral-sh/uv/releases" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a> · <a href="https://github.com/astral-sh/uv/pull/23535" target="_blank" rel="noopener noreferrer">PR #23535 (CPython 3.14.11, 3.15.3 &amp; PyPy 3.12.15 8.1.1)</a> · <a href="https://github.com/astral-sh/uv/pull/23696" target="_blank" rel="noopener noreferrer">PR #23696 (pip 26.3.1 &amp; single OpenSSL)</a> · <a href="https://github.com/astral-sh/uv/pull/23707" target="_blank" rel="noopener noreferrer">PR #23707 (macOS install paths)</a> · <a href="https://github.com/astral-sh/uv/pull/23693" target="_blank" rel="noopener noreferrer">PR #23693 (--allow-insecure-host scoping)</a> · <a href="https://github.com/astral-sh/uv/pull/23695" target="_blank" rel="noopener noreferrer">PR #23695 (weak ETag &amp; wheel resume)</a></p>
