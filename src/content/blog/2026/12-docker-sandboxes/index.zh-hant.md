---
title: "Docker Sandboxes（sbx v0.57.0）深度解析：MicroVM 隔離、憑證代理、內建推論與實測差異"
description: "深入解析 Docker Sandboxes（sbx v0.57.0）：原生 microVM 與容器隔離差異、跨平台 Hypervisor、主機端憑證注入代理、實驗性 nerdbox GPU 直通、雲端與內建推論費率，以及官方文件查核差異。"
pubDate: 2026-12-30T18:15:00+01:00
category: "AI Infrastructure"
tags: ["Docker", "Sandboxes", "MicroVM", "AI Agents", "Security", "Virtualization", "CLI"]
keywords: ["Docker Sandboxes", "sbx CLI v0.57.0", "microVM 隔離", "AI 程式代理沙盒", "Docker Hardened Images", "憑證注入代理", "sentinel token", "nerdbox GPU 直通", "Hypervisor.framework", "Windows Hypervisor Platform", "KVM", "Docker AI Models", "sbx flex", "sbx+", "MCP Gateway", "Docker Sandboxes 定價"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Docker Sandboxes 官方架構圖，呈現自主 AI 程式代理在獨立 microVM 與私有 Docker Engine 中執行的隔離邊界"
---

# Docker Sandboxes（sbx v0.57.0）深度解析：MicroVM 隔離、憑證代理、內建推論與實測差異

讓自主 AI 程式代理直接在你的筆電上動手，就像**為了粉刷一間臥室，卻把整棟房子的總鑰匙交給裝修師傅**。就算它沒有惡意，一次下錯指令也可能刪掉家目錄檔案、讀走儲存的 **API（應用程式介面）** 金鑰，或是弄壞其他正在執行的專案。[**Docker Sandboxes**](https://www.docker.com/products/docker-sandboxes/) 的解法，是替每個 AI 代理工作階段準備一間**上鎖的獨立租屋小套房**——有自己的水電管線與門鎖，而不是跟你共用客廳。它透過獨立的 **`sbx`** **CLI（命令列介面）** 工具（**不需要安裝 Docker Desktop**）與網頁主控台 [`sandboxes.docker.com`](https://sandboxes.docker.com/) 提供服務，把 Claude Code、Codex、Copilot、Cursor 與 OpenCode 等代理放進專屬的 **microVM（輕量級虛擬機，擁有獨立的 Linux 核心）** 裡執行。截至 **`2026-12-30`**，最新穩定版為 **`v0.57.0`**（`2026-12-16` 發布），夜間建置版持續更新至 `2026-12-29`。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://www.docker.com/products/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Product Page</a> · <a href="https://docs.docker.com/sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Docs (canonical)</a> · <a href="https://github.com/docker/sbx-releases" target="_blank" rel="noopener noreferrer">docker/sbx-releases (GitHub)</a> · <a href="https://docs.docker.com/sandboxes/architecture/" target="_blank" rel="noopener noreferrer">Architecture</a> · <a href="https://docs.docker.com/sandboxes/security/isolation/" target="_blank" rel="noopener noreferrer">Security &amp; Isolation</a> · <a href="https://docs.docker.com/sandboxes/network-access/" target="_blank" rel="noopener noreferrer">Network Access</a> · <a href="https://docs.docker.com/subscription-billing/plans/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Billing &amp; Plans</a> · <a href="https://www.usenix.org/conference/nsdi20/presentation/agache" target="_blank" rel="noopener noreferrer">Firecracker: Lightweight Virtualization for Serverless Applications</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30 秒重點總覽 // DOCKER SANDBOXES · sbx v0.57.0</span>
    <p class="mfig-lead-kicker">每個 AI 程式代理工作階段各配一台專屬 microVM，內建私有 Docker Engine、主機端憑證代理、本機至雲端搬移流程，以及選配的預付開源權重模型推論。</p>
    <h3 class="mfig-lead-title">讓它與一般容器拉開距離的三個設計選擇。</h3>
    <p class="mfig-lead-sub">已於 2026-12-30 對照官方文件、發行說明與定價頁查核（最新穩定版：v0.57.0 · 2026-12-16）。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 12h6"/><path d="M12 9v6"/></svg></div>
      <div class="mfig-tag">01 / 單一代理單一 MICROVM</div>
      <h4>獨立核心與私有 Docker</h4>
      <p>直接執行於 Apple Hypervisor.framework、Windows Hypervisor Platform（WHP）或 Linux KVM（核心虛擬機模組）等原生虛擬機器監視器（Hypervisor）。代理在虛擬機內擁有 sudo（客體管理員權限）與私有 Docker Engine，完全不碰主機 daemon（背景服務）。</p>
      <div class="mfig-meta">免裝 DOCKER DESKTOP</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
      <div class="mfig-tag">02 / 哨兵代理機制</div>
      <h4>真實金鑰留在主機端</h4>
      <p>代理只看得到假的佔位符憑證。主機端正向代理（對外守門員）檢查出站網路政策後，才在流量離開 microVM 後換成真實金鑰。</p>
      <div class="mfig-meta">本機 CLI 預設封鎖對外 TCP</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg></div>
      <div class="mfig-tag">03 / 本機到雲端</div>
      <h4>&#36;0.07/vCPU-hr + 內建模型</h4>
      <p>本機執行免費；雲端算力提供 micro（1 vCPU，虛擬核心）到 xl（16 vCPU）按秒計費，另支援預付制 GLM-5.3、GLM-5.3 Flash、Kimi K3.1 Pro 與 DeepSeek V4.1 Flash。</p>
      <div class="mfig-meta">sbx flex · sbx+（&#36;20/月）</div>
    </div>
  </div>
</section>

---

## 1. 為什麼一般容器對自主 AI 代理還不夠？

傳統的 Linux 容器會與主機共用同一個**作業系統核心（負責調度硬體與記憶體的中央交通警察）**。跑你自己寫的可信網頁服務沒什麼問題，因為只需要整齊地把各服務隔開；但如果讓自主 AI 代理進到一個掛載了主機 **Docker Socket（通往主機 Docker 的控制通道）** 的容器裡，它就等於拿到整棟大樓的鑰匙——可以啟動**特權容器（近似主機層級權限）**並直接碰觸你的本機系統。

<figure class="mfig"><img src="/images/docker-sandboxes/official-container-diagram.avif" alt="Docker 官方示意圖，顯示 AI 代理在一般 Linux 容器中與其他應用程式及資料庫容器共用主機核心" width="1200" height="630" loading="lazy" /><figcaption>Docker 官方比較圖：在一般容器中的 AI 代理，會與鄰近的應用程式與資料庫容器共用同一個主機 Linux 核心。來源：<a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Docker Sandboxes vs. Containers</a>。</figcaption></figure>

Docker Sandboxes 把安全牆下移到 **Hypervisor（虛擬機器監視器，在硬體層隔開各台虛擬機的薄層軟體）**。每個代理各自擁有獨立的 microVM、專屬 Linux 核心、隔離檔案系統、隔離網路堆疊與私有 Docker Engine。在虛擬機內部，代理以非 root 的 `agent` 使用者身分執行，並享有 **`sudo`（該客體虛擬機內的管理員權限）**，可以自由安裝套件、建置 Docker 映像檔與跑測試，同時不危及主機安全。

<figure class="mfig"><img src="/images/docker-sandboxes/official-microvm-diagram.avif" alt="Docker 官方示意圖，顯示 AI 代理執行於擁有獨立客體核心、私有 Docker Engine 與原生 Hypervisor 邊界的 Docker Sandbox microVM" width="1200" height="630" loading="lazy" /><figcaption>Docker Sandboxes 官方 microVM 架構圖：代理在虛擬機內持有 <code>sudo</code> 權限與私有 Docker Engine，真正的安全邊界則由原生 Hypervisor 把關。來源：<a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Docker Sandboxes vs. Containers</a>。</figcaption></figure>

| 執行方式 | 隔離邊界 | Docker 存取權限 | 主要適用場景 |
| --- | --- | --- | --- |
| **Docker Sandboxes（microVM）** | 硬體輔助虛擬機（原生 Hypervisor、獨立核心） | 每台虛擬機獨立的私有 Docker Engine | 自主 AI 程式代理 |
| **容器 + 掛載 Socket** | 部分隔離（Linux 命名空間——共用單一核心的作業系統圍欄） | 共用主機 Docker daemon | 可信賴的內部工具 |
| **Docker-in-Docker（DinD）** | 部分隔離（特權容器、共用核心） | 容器內巢狀 daemon | CI/CD（持續整合／持續交付）建置管線 |
| **直接在本機執行** | 無 | 主機 daemon 與完整檔案系統 | 人工手動開發 |

內建沙盒採用 **Debian 13 DHI（Docker Hardened Images，經過安全性強化的精簡基礎映像檔）**，預裝 Git、GitHub CLI（`gh`）、Docker Engine/CLI/Compose/Buildx、`curl`、`jq`、`ripgrep`、`make`、**SSH（安全外殼協定）**，以及 Python、`pip`、`uv` 等開發環境套件。

---

## 2. 底層架構：`sbx` CLI、平台 Hypervisor 與 GPU（圖形處理器）直通

不同於舊版教學將它寫成 `docker sandbox ...`（Docker Desktop 外掛），現行產品已經改為**獨立的 `sbx` 執行檔**。在本機端完全**不需要安裝 Docker Desktop** 或主機 Docker Engine。若要使用雲端沙盒，需安裝 **`sbx >= 0.45.0`**，並透過 `https://api.sandboxes-cloud.docker.com` 連線（詳見 [REST API 參考文件](https://docs.docker.com/reference/api/sandboxes/latest/)）。

<figure class="mfig"><img src="/images/docker-sandboxes/fig01-microvm-isolation-architecture.svg" alt="Docker Sandboxes sbx v0.57.0 單色架構圖，呈現原生主機 Hypervisor（Apple Hypervisor.framework、WHP、KVM）、客體 microVM 與私有 Docker Engine、主機端正向代理，以及位於 microVM 外的本機 stdio MCP 伺服器" width="920" height="440" loading="lazy" /><figcaption><code>sbx</code>（v0.57.0）架構總覽：原生主機 Hypervisor 隔離每個代理的客體核心與私有 Docker Engine，正向代理與 MCP（模型上下文協定）閘道則留在主機端。特別注意：本機 <code>stdio</code>（標準輸入／輸出）MCP 伺服器會<strong>執行在主機上（microVM 外部）</strong>。</figcaption></figure>

| 作業系統 | 最低版本與 CPU 需求 | 原生 Hypervisor 後端 | 安裝指令 |
| --- | --- | --- | --- |
| **macOS** | macOS Sonoma 14+，僅限 **Apple Silicon** | Apple `Hypervisor.framework` | `brew trust docker/tap && brew install docker/tap/sbx` |
| **Windows** | Windows 11，64 位元 Intel/AMD | **WHP**（Windows Hypervisor Platform） | `winget install -h Docker.sbx` *（或 `DockerSandboxesMachine.msi`）* |
| **Linux** | Ubuntu 24.04+，`x86_64` 或 `arm64`（Mint/Pop!_OS 未經測試／不支援） | **KVM**（核心虛擬機模組，`/dev/kvm`） | `curl -fsSL https://get.docker.com \| sudo SBX=1 sh` |

若公司網路設有防火牆，官方列出本機運作必備的九個允許網域：`login.docker.com`、`hub.docker.com`、`api.docker.com`、`marlin-2.docker.com`、`marlin-api.docker.com`、`registry-1.docker.io`、`auth.docker.io`、`dhi.io` 以及 `sbx-diagnostics.s3.us-east-1.amazonaws.com`。

### 實驗性 NVIDIA GPU 直通（`nerdbox`）

在虛擬機管理層，Docker 的 [GPU 直通文件](https://docs.docker.com/sandboxes-cli/configuration/gpu-passthrough/)指向 **`nerdbox`**（`nerdbox-nvidia-bundle.erofs`），與 Apache-2.0 開源子專案 [`containerd/nerdbox`](https://github.com/containerd/nerdbox) 一致。白話說明兩個關鍵詞：
- **VFIO**（虛擬功能輸入輸出）讓主機把整張實體顯示卡直接交給單一 microVM 獨佔使用。
- **EROFS**（增強型唯讀檔案系統）是一種緊湊的唯讀 Linux 映像檔格式，用來將對應版本的 NVIDIA 驅動套件掛載進客體虛擬機。

實驗性 GPU 直通僅支援 **`x86_64` Linux 主機**（不支援 Arm、macOS 或 Windows），且需要一張獨立、**未綁定的 NVIDIA GPU（未被主機系統占用）**，並於 **BIOS（韌體設定）** 開啟 **IOMMU（輸入／輸出記憶體管理單元）**：

```bash
# 開啟實驗性 GPU 直通旗標（僅限 x86_64 Linux + 獨立 NVIDIA GPU）
sbx settings set platform.allowExperimentalFeatures true
sbx settings set feature.sandbox-gpu true
```

此外還必須從對應客體核心版本的 `nerdbox-nvidia-modules-x86_64.zip` 發行壓縮檔建置 `/usr/libexec/nerdbox-nvidia-bundle.erofs`，且**每次升級 `sbx` 後都必須重新建置**。

---

## 3. 工作區模式、網路政策與憑證注入

### 連接程式碼的三種模式

1. **無掛載（Mountless）**（`sbx create --name scratch claude`）：不掛載任何主機資料夾，代理直接在 `/home/agent/workspace` 工作。檔案會在停止/重啟後保留，執行 `sbx rm` 時刪除。
2. **直接掛載（Direct mount）**（`sbx run claude` 或指定路徑）：透過 **Virtiofs（高速虛擬機共用資料夾驅動）** 讀取快取，將主機資料夾以相同絕對路徑讀寫掛載。指向工作區外部的硬連結仍可能被追蹤（符號連結則受限）。官方提醒避開 **SMB/NFS（網路磁碟／網路檔案共享協定）** 或雲端同步資料夾以免效能低落。
3. **複製模式（Clone mode）**（Git 專案加上 `--clone`）：主機儲存庫以**唯讀**方式掛載在 `/run/sandbox/source`，代理在虛擬機內修改私有的可寫複本，主機則多出 `sandbox-<name>` Git 遠端供拉回提交。**重要提醒：** 唯讀掛載仍會讓代理*讀取*到未追蹤或被 gitignore 排除的檔案（例如 `.env` 或 `.git/config`）。

從 **`v0.57.0`** 起，本機沙盒也收緊了**敏感狀態掛載封鎖**：凡是重疊到 `~/.config/sbx` 或憑證資料夾的新掛載（包含唯讀掛載與上層資料夾 `~/.config`），預設都會被拒絕，除非明確開啟 `mounts.allowSensitiveState`。

### 大廳櫃台比喻：哨兵憑證替換機制

你可以把 Docker 的**正向代理（Forward Proxy，所有對外連線都必須經過的主機端守門員）**想像成**飯店大廳櫃台**。你絕對不會把房間真鑰匙交給外送員，而是只給他一張叫做 **Sentinel Token（哨兵憑證）** 的假房卡；當外送員走到櫃台準備前往允許的目的地時，櫃台人員核對白名單後，才把假房卡換成真實金鑰送出請求。

<figure class="mfig"><img src="/images/docker-sandboxes/fig02-network-credential-flow.svg" alt="六步驟哨兵憑證替換流程與本機 CLI 及雲端網頁主控台預設網路政策不對稱比較圖" width="920" height="420" loading="lazy" /><figcaption>左圖：六步驟哨兵憑證替換流程確保真實 API 金鑰永不進入 microVM。右圖：關鍵預設差異——本機 CLI 沙盒預設封鎖所有對外 TCP 連線，但網頁主控台建立的雲端沙盒預設為 <code>Open</code>。</figcaption></figure>

幾個必須牢記的網路與邊界預設值：
- **對外流量規則：** 依據 Docker 的 [Security Defaults（預設安全性）](https://docs.docker.com/sandboxes/security/defaults/) 與 [Network Access（網路存取）](https://docs.docker.com/sandboxes/network-access/) 規範，本機 CLI 沙盒預設封鎖所有對外 **TCP**（傳輸控制協定，涵蓋 HTTP、HTTPS 與 SSH）的 **Egress（外連流量）**。對外 **UDP（使用者資料報協定，如串流／DNS）** 預設關閉（實驗性選開），**ICMP（網際網路控制訊息協定，`ping` 使用）** 封鎖，沙盒之間也無法直接互連。
- **政策預設集：** `Locked Down`（全封鎖）、`Balanced`（開放常見開發服務）與 `Open`（開放所有對外 TCP）。**務必注意：** 透過網頁主控台建立的雲端沙盒預設為 **`Open`**。
- **SSH 代理與剪貼簿：** 只要主機存在可辨識的 SSH 代理 Socket，預設會開啟 SSH 代理轉發（私鑰留在主機，但沙盒可請求簽署）；寫入主機剪貼簿（`clipboard.textCopy`）則**預設關閉**。
- **MCP 閘道邊界提醒：** **MCP（Model Context Protocol，讓 AI 工具呼叫外部輔助程式的標準協定）** 的閘道執行在主機上。遠端 MCP 伺服器走網路轉發，但**本機 `stdio`（標準輸入/輸出）MCP 伺服器會直接執行在主機上、microVM 之外**——若它會啟動容器，用的就是主機的 Docker daemon。自 `v0.57.0` 起已支援 MCP 協定版本 `2026-07-28`。

---

## 4. 內建推論與雲端定價（`2026-12-30` 查核）

Docker Sandboxes 主打 **「remocal」（遠端 + 本機）** 工作流（[Local & Cloud 文件](https://docs.docker.com/sandboxes/local-and-cloud/)、[部落格：Local vs. Cloud](https://www.docker.com/blog/docker-sandboxes-local-vs-cloud/)）：平常在本機免費開發，需要長時間或平行運算時再用 `sbx --cloud` 啟用按秒計費的雲端沙盒。你也可以選用 `2026-12-17` 公布的 **Docker AI Models** 內建推論閘道（[Models & Inference 文件](https://docs.docker.com/sandboxes/models/)、[Billing & Plans 帳務說明](https://docs.docker.com/subscription-billing/plans/docker-sandboxes/)），免去申請多家模型商帳單的麻煩，直接替 `Claude Code`、`Codex`、`Hermes` 與 `OpenCode` 供應預付制開源權重模型。

<figure class="mfig"><img src="/images/docker-sandboxes/official-inference-models.avif" alt="Docker Sandboxes 官方內建推論視覺圖，於深色終端機紀錄背景上展示 DeepSeek、Kimi 與 Z.ai 單色標誌" width="1180" height="576" loading="lazy" /><figcaption>Docker Sandboxes 官方內建推論視覺圖，列出支援的開源權重模型供應商（DeepSeek、Kimi 與 Z.ai）。來源：<a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Built-in Inference</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/docker-sandboxes/official-inference-credits.avif" alt="Docker Sandboxes 官方推論額度介面卡片，顯示 GLM-5.3、GLM-5.3 Flash、Kimi K3.1 Pro 與 DeepSeek V4.1 Flash 使用進度與每月 30 美元額度" width="1180" height="576" loading="lazy" /><figcaption>官方推論額度介面卡片，呈現 <code>sbx+</code> 每 31 天重設的 &#36;30 月額度於 GLM-5.3、GLM-5.3 Flash、Kimi K3.1 Pro 與 DeepSeek V4.1 Flash 的用量分配。來源：<a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Built-in Inference</a>。</figcaption></figure>

### 方案與雲端算力規格表

| 方案 | 月費 | 內含雲端沙盒 | 每月推論額度 | 限時運算抵用金 |
| --- | --- | --- | --- | --- |
| **僅限本機（Local only）** | 免費（允許商業使用） | 使用本機電腦 | 自備金鑰或預付儲值 | 不適用 |
| **`sbx flex`** | \$0/月（隨用隨付） | 無（按秒計費） | 無（預付儲值） | 一次性 \$50（6 個月後到期） |
| **`sbx+`** | **\$20/月**（限時價格） | 1 台全天候雲端沙盒 | **\$30/月**（每 31 天重設，未用額度到期失效） | \$250（2027 年 1 月底前兌換，有效 6 個月） |

預付推論儲值自付款日起有效 **365 天**，且**不會產生額外超額費用**——餘額歸零時推論服務只會暫停。雲端算力依 **`$0.07/vCPU-hr`**（**vCPU** = 虛擬核心）按秒計費：

| 規格（`--type`） | vCPU | 記憶體 | 每小時價格 |
| --- | :---: | :---: | :---: |
| `micro` | 1 | 2 GB | **\$0.07** |
| `small` | 2 | 4 GB | **\$0.14** |
| `medium` | 4 | 8 GB | **\$0.28** |
| `large` | 8 | 16 GB | **\$0.56** |
| `xl` | 16 | 32 GB | **\$1.12** |

### 內建推論費率表（每 100 萬 Tokens）

| 模型 | 輸入（Input） | 快取輸入（Cached） | 輸出（Output） |
| --- | :---: | :---: | :---: |
| **GLM-5.3** | \$1.40 | \$0.14 | \$4.40 |
| **GLM-5.3 Flash** | \$0.15 | \$0.03 | \$0.50 |
| **Kimi K3.1 Pro** | \$2.00 | \$0.20 | \$10.00 |
| **DeepSeek V4.1 Flash** | \$0.30 | \$0.007 | \$1.20 |

*（產品頁另註明 `GLM-5.4` 即將推出。）*

<figure class="mfig"><img src="/images/docker-sandboxes/fig03-cloud-pricing-comparison.svg" alt="Docker Sandboxes 雲端算力每小時費率與內建推論每百萬 Tokens 價格靜態比較圖" width="920" height="400" loading="lazy" /><figcaption>Docker Sandboxes 官方費率比較：上方為 <code>$0.07/vCPU-hr</code> 線性計費的雲端算力，下方為內建推論模型每 100 萬 Tokens 單價（<code>2026-12-30</code> 查核）。</figcaption></figure>

---

## 5. 效能基準、版本節奏與 Firecracker 參考脈絡

**基準數據透明說明：** 截至 `2026-12-30`，Docker 在產品頁、架構文件與部落格文章中**並未公開任何官方啟動時間、延遲或記憶體開銷的實測數據**。文件僅以定性方式說明 microVM *「數秒內啟動」*、Virtiofs 讀取快取可加速 `git status`，以及 `v0.57.0` 發行說明提到互動式雲端終端機*「通常在約 30 秒內重新連線」*。

若想了解輕量級 microVM 的基礎學術表現，可參考 Agache 等人的經典論文 [*Firecracker: Lightweight Virtualization for Serverless Applications*](https://www.usenix.org/conference/nsdi20/presentation/agache)（USENIX **NSDI** — *Networked Systems Design and Implementation* 2020；[PDF](https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf)）。但請**切勿把 Firecracker 的數據直接套用到 Docker Sandboxes**——後者採用原生平台 Hypervisor 與 `nerdbox`，並非 Firecracker。

[`docker/sbx-releases`](https://github.com/docker/sbx-releases)（截至 `2026-12-30` 為 `602` 顆星；[CLI 發行說明](https://docs.docker.com/sandboxes-cli/release-notes/)）維持約每週一版的節奏（核心執行環境已達 **GA 正式發布版**，而 GPU 直通等旗標仍屬實驗性功能）：
- **`v0.57.0`（`2026-12-16`）：** 新增 `--type` 規格預設與 `--ttl none`、移除 `SBX_NO_TELEMETRY`、收緊 `~/.config/sbx` 掛載封鎖、棄用 **Kit（可重複使用的沙盒設定與封裝範本）** v1/v2 改推 v3，並支援 MCP `2026-07-28`。
- **`v0.56.0`（`2026-12-09`）：** 棄用 `sbx kit add`、新增 Windows/**WSL（Windows 子系統 Linux）** 邊界警告、導入 `secret.allowPlaintextHTTP` 與 `X-SBX-Sandbox-ID` / `Name` MCP 標頭。
- **`v0.55.2`（`2026-12-08`）：** 接續 `v0.55.x` 憑證標頭綁定強化的修補版本。*（註：第三方資料提及 `v0.55.0` 存在 `CVE-2026-136998` 第三方 kit 憑證網域綁定議題，在直接對照 GitHub Security Advisories 或 **CVE（通用漏洞與揭露）** 資料庫 **NVD（美國國家漏洞資料庫）** 確認前應視為未證實訊息。）*

---

## 6. 官方文件查核差異與實務限制

在團隊導入前，以下七項經查核的差異與限制值得特別留意：

1. **文件網址重導向：** 行銷頁連向 `docs.docker.com/ai/sandboxes/`，實際會重導向至正式網址 [`docs.docker.com/sandboxes/`](https://docs.docker.com/sandboxes/)。
2. **支援代理清單不一致（FAQ vs. CLI 文件）：** 產品頁 [FAQ](https://docs.docker.com/sandboxes/faq/) 宣稱支援 **Gemini**、**Warp** 與 **NanoClaw**（以及 Cursor、Copilot、Claude Code、Codex、Kiro）；但 [`docs.docker.com/sandboxes-cli/agents/`](https://docs.docker.com/sandboxes-cli/agents/) 實際列出 **Antigravity、Claude Code、Codex、Copilot、Cursor、Devin、Docker Agent、Droid、Kiro、OpenCode 與 Shell**，並未列出 Gemini、Warp 與 NanoClaw。
3. **預設網路政策不對稱：** 本機 CLI 沙盒預設**封鎖所有對外 TCP**，但**從網頁主控台建立的雲端沙盒預設為 `Open`**。若專案含有機密資料，請務必手動收緊雲端網路政策。
4. **舊版 `docker sandbox` 與新版獨立 `sbx`：** 早期文章多介紹 `docker sandbox ...`（Docker Desktop 外掛），現行產品已是獨立的 `sbx` 執行檔，舊版 kit 格式 v1/v2 與 `sbx kit add` 也已在 `v0.56`–`v0.57` 標記棄用。
5. **`sbx move` 只搬移磁碟，不搬移記憶體：** 執行 `sbx move <name> --to cloud` 僅複製**檔案系統**，執行中的程序會停止，抵達雲端後需自行重啟。
6. **本機 `stdio` MCP 伺服器在 microVM 之外執行：** 不同於代理與私有 Docker Engine，本機 `stdio` MCP 伺服器直接執行於你的主機作業系統上。
7. **定價與促銷文案落差：** 產品頁註腳寫著*「自備推論金鑰」*，但相鄰區塊主推預付內建推論（帳務文件證實兩者皆支援）。此外，`2026-12-17` 部落格強調 **`sbx+` 的 \$250 抵用金**，產品 FAQ 則強調 **`sbx flex` 的 \$50 抵用金**。*（補充觀察：行銷頁的社群 `og:image` 仍使用通用的 `docker-og-default.png`，而非專屬產品美術圖。）*

---

## 7. 快速上手

透過 Homebrew（`macOS`）、`winget`（`Windows`）或安裝腳本（`Ubuntu 24.04+`）安裝完成後（詳見 [CLI Install](https://docs.docker.com/sandboxes-cli/install/) 與 [How to Sandbox Claude Code](https://www.docker.com/blog/how-to-sandbox-claude-code/)），只要一行指令就能啟動隔離的 Claude Code 工作階段：

```bash
# 在目前專案啟動本機 microVM 沙盒（免裝 Docker Desktop）
sbx run claude

# 建立不掛載任何主機資料夾的純淨練習環境
sbx create --name scratch claude

# 將沙盒檔案系統搬移至雲端虛擬機（會停止執行中的程序）
sbx move scratch --to cloud
```

---

## 8. 關鍵術語與縮寫對照表

| 術語 / 縮寫 | 白話說明 |
| --- | --- |
| **API / CLI** | 應用程式介面（遠端服務呼叫端點）／命令列介面（終端機操作工具）。 |
| **DHI** | Docker Hardened Images——內建沙盒採用的安全性強化精簡 Debian 13 基礎映像檔。 |
| **Egress / TCP** | 離開虛擬機的對外流量／傳輸控制協定，涵蓋 HTTP、HTTPS 與 SSH 連線。 |
| **EROFS** | 增強型唯讀檔案系統——`nerdbox` 用來封裝 NVIDIA 驅動套件的緊湊 Linux 映像格式。 |
| **Forward Proxy（正向代理）** | 主機端守門員，負責檢查對外連線白名單並將假憑證替換成真實金鑰。 |
| **GA** | General Availability（正式發布版），代表可投入正式環境使用。 |
| **Hypervisor** | 在硬體輔助下隔離各台虛擬機的底層虛擬化軟體（如 `Hypervisor.framework`、WHP、KVM）。 |
| **KVM / WHP** | Linux 核心虛擬機模組／Windows Hypervisor Platform，各平台的原生虛擬化後端。 |
| **MCP / `stdio`** | 模型上下文協定（AI 呼叫外部工具的標準）／本機伺服器使用的標準輸入輸出串流。 |
| **microVM** | 輕量級虛擬機，擁有獨立 Linux 核心，但比傳統虛擬機更精簡且啟動更快。 |
| **Sentinel Token（哨兵憑證）** | 虛擬機內給代理看的假佔位符金鑰，流出主機代理時才替換成真實憑證。 |
| **`sudo`** | 在客體 microVM 內取得管理員權限的指令（仍受限於外層 Hypervisor 邊界）。 |
| **vCPU** | 分配給雲端沙盒的虛擬 CPU 核心數（從 `micro` 的 1 核到 `xl` 的 16 核）。 |
| **VFIO** | 虛擬功能輸入輸出——將實體 GPU 直接直通給單一 microVM 使用的 Linux 機制。 |

<p class="mfig-source-note"><span class="mfig-source-label">全部官方原文來源</span> <a href="https://www.docker.com/products/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Product Page</a> · <a href="https://sandboxes.docker.com/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Web Console</a> · <a href="https://docs.docker.com/sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Docs</a> · <a href="https://docs.docker.com/sandboxes/architecture/" target="_blank" rel="noopener noreferrer">Architecture</a> · <a href="https://docs.docker.com/sandboxes/security/isolation/" target="_blank" rel="noopener noreferrer">Security &amp; Isolation</a> · <a href="https://docs.docker.com/sandboxes/security/defaults/" target="_blank" rel="noopener noreferrer">Security Defaults</a> · <a href="https://docs.docker.com/sandboxes/models/" target="_blank" rel="noopener noreferrer">Models &amp; Inference</a> · <a href="https://docs.docker.com/sandboxes/network-access/" target="_blank" rel="noopener noreferrer">Network Access</a> · <a href="https://docs.docker.com/sandboxes/local-and-cloud/" target="_blank" rel="noopener noreferrer">Local &amp; Cloud</a> · <a href="https://docs.docker.com/sandboxes/faq/" target="_blank" rel="noopener noreferrer">FAQ</a> · <a href="https://docs.docker.com/sandboxes-cli/install/" target="_blank" rel="noopener noreferrer">CLI Install</a> · <a href="https://docs.docker.com/sandboxes-cli/agents/" target="_blank" rel="noopener noreferrer">CLI Supported Agents</a> · <a href="https://docs.docker.com/sandboxes-cli/release-notes/" target="_blank" rel="noopener noreferrer">CLI Release Notes</a> · <a href="https://docs.docker.com/sandboxes-cli/configuration/gpu-passthrough/" target="_blank" rel="noopener noreferrer">GPU Passthrough</a> · <a href="https://docs.docker.com/subscription-billing/plans/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Billing &amp; Plans</a> · <a href="https://docs.docker.com/reference/api/sandboxes/latest/" target="_blank" rel="noopener noreferrer">REST API Reference</a> · <a href="https://github.com/docker/sbx-releases" target="_blank" rel="noopener noreferrer">docker/sbx-releases (GitHub)</a> · <a href="https://github.com/containerd/nerdbox" target="_blank" rel="noopener noreferrer">containerd/nerdbox (GitHub)</a> · <a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Blog: Built-in Inference</a> · <a href="https://www.docker.com/blog/docker-sandboxes-local-vs-cloud/" target="_blank" rel="noopener noreferrer">Blog: Local vs. Cloud</a> · <a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Blog: Sandboxes vs. Containers</a> · <a href="https://www.docker.com/blog/how-to-sandbox-claude-code/" target="_blank" rel="noopener noreferrer">Blog: How to Sandbox Claude Code</a> · <a href="https://www.usenix.org/conference/nsdi20/presentation/agache" target="_blank" rel="noopener noreferrer">Firecracker: Lightweight Virtualization for Serverless Applications</a> (<a href="https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf" target="_blank" rel="noopener noreferrer">PDF</a>)</p>
