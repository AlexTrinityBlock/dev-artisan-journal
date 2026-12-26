---
title: "NVIDIA-Labs Open Computer Agent (NOCA)：五大安全控制與單次嘗試基準測試解析"
description: "深度拆解 NVIDIA 開源電腦操作代理框架 NOCA（Apache-2.0）：三域 OpenShell 隔離架構、Ed25519 簽章目標控制器、對抗 TOCTOU 與重放風險的五大確定性安全控制，以及 OSWorld、WebArena-Verified、MyPCBench、WeaveBench 完整單次嘗試成績。"
pubDate: 2026-12-26T15:10:00+01:00
category: "AI Agents"
tags: ["NVIDIA", "Computer Use", "AI Agents", "Security", "Sandboxing", "Benchmarks", "Open Source"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "NVIDIA-Labs Open Computer Agent (NOCA) 專文封面圖，呈現官方三域安全架構圖"
---

# NVIDIA-Labs Open Computer Agent (NOCA)：五大安全控制與單次嘗試基準測試解析

多數**電腦操作代理（Computer-Use Agent，簡稱 CUA）**——亦即能像人類一樣操作圖形桌面、瀏覽器與終端機的 AI 代理——仍將「規劃」與「權限」塞進同一個程序。只要該程序同時握有模型 **API**（應用程式介面）金鑰、外部服務憑證與未隔離的桌面**虛擬機（VM）**，一次提示詞注入或過期截圖點擊，就可能引發難以挽回的副作用。NVIDIA 於 2026 年 12 月以 Apache-2.0 授權開源的 **NVIDIA-Labs Open Computer Agent（`NVIDIA/NOCA`）**（`v0.0.1` 於 12 月 16 日發布，`v0.0.2` 於 12 月 23 日發布），採取了更嚴謹的系統設計：**將「提議」與「授權」徹底分離**。大型語言模型（LLM）只在受限的**沙箱（Sandbox）**內提出計畫、操作步驟與完工評估；至於要動用哪把憑證、動作是否仍對應最新畫面、以及任務何時才算完成，則全數交由模型外部的確定性程式碼裁決。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/NVIDIA/NOCA" target="_blank" rel="noopener noreferrer">NVIDIA/NOCA (GitHub)</a> · <a href="https://arxiv.org/abs/2612.29645" target="_blank" rel="noopener noreferrer">NVIDIA-Labs Open Computer Agent (NOCA): Secure, Scalable Computer Use (arXiv:2612.29645)</a> · <a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope (NVIDIA Research Blog)</a> · <a href="https://docs.nvidia.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">NVIDIA NOCA Official Docs</a></p>

---

## 1. 儲存庫現況與核心技術棧

截至 2026 年 12 月 26 日，`NVIDIA/NOCA` 在 GitHub 上已累積 **13,210 Stars**、**1,158 Forks** 與 **121 個未關閉 Issue**（Apache License 2.0）。程式碼結合了以 **Pydantic AI** 打造的 Python 代理執行期（`agent/`，約 5.39 MB）、以 **Go/Cobra** 撰寫的 **CLI**（命令列介面）與主機路由器（`cmd/`、`internal/`、`main.go`，約 4.02 MB，需 Go `1.26.12`），以及 **MDX**（可嵌入 JSX 元件的 Markdown）文件（`hosted_docs/`，約 1.07 MB）。官方容器映像發布於 `ghcr.io/nvidia/noca`（基底為 `nvcr.io/nvidia/base/ubuntu:24.04`），簽章位於 `ghcr.io/nvidia/noca/signatures`，映像本身不包含任何模型權重。

| 版本 | 發布日期 (UTC) | 主要更新內容 |
| --- | --- | --- |
| **`v0.0.1`** | 2026-12-16 | 首次公開發布：CLI 執行檔（`linux_amd64`、`linux_arm64`、`darwin_amd64`、`darwin_arm64`）、已簽章控制器封存檔（Linux x86\_64/arm64、macOS arm64、Windows）、`install.sh`、`install-agent-skill.sh`、`agent-image.json` 與 **SPDX**（Software Package Data Exchange）格式的 **SBOM**（軟體物料清單）。 |
| **`v0.0.2`** | 2026-12-23 | 新增對 Qwen、DeepSeek、Kimi、GLM、Gemma、Nemotron 與 Inkling 指定版本的自動模型相容性設定、畸形參數復原機制、`noca sandbox config set / view / reset`、`noca task start --model-config <file>`、增量事件輪詢（`noca task events --after <seq>`）、儲存庫內建 Codex 測試框架（`noca-codex:local`）、Linux X11 重繪與座標映射修正（含 Qwen3.5 35B A3B 與 Qwen3.6）、Multipass cloud-init stdin 修正，以及控制器執行期 SBOM。 |

---

## 2. 三域架構：把「提議」留在沙箱，把「權限」留在外面

NOCA 將執行環境劃分為三個互不混用的信任域，彼此透過明確驗證過的通道通訊，而非共用檔案系統或環境變數。

<figure class="fig">
  <img src="/images/nvidia-noca/official-fig01-architecture.avif" alt="NVIDIA Research 官方 NOCA 三域安全架構圖，展示 Operator Host、OpenShell Agent Sandbox 與 Target VM 控制器" width="1280" height="401" loading="lazy" />
  <figcaption>圖 1 — NVIDIA-Labs Open Computer Agent (NOCA) 官方三域架構圖：操作者主機中介憑證與核准、OpenShell 沙箱在零主機密鑰下運行模型迴圈，目標 VM 則暴露經過驗證的控制器。來源：<a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a>。</figcaption>
</figure>

### 域 1：操作者主機（Operator Host，獨佔所有憑證）

操作者主機執行 Go/Cobra `noca` CLI、**OpenShell** 閘道（透過 **mTLS** 雙向傳輸層安全協定與自建閘道 **CA** 憑證授權單位建立身分），以及主機憑證庫（`~/.noca`，底層為作業系統（OS）Secret Service 或無頭 `systemd-creds --user`）。三個主機中介服務完全位於沙箱之外：

- **模型路由器（Model Router）：** 沙箱只提交邏輯模型別名（`noca/planning`、`noca/general`）與允許的請求路徑；主機再補上供應商 API 金鑰與上游模型 ID，並可選配 **NeMo Guardrails** 輸入檢查。
- **工具中繼（Tool Relay）：** 呼叫外部 **MCP**（Model Context Protocol）工具時，沙箱送出帶精確參數的簽章呼叫；主機驗證簽章、一次性隨機數（nonce）、對等程序、授權範圍與單次人類核准後，才附加 **OAuth**（開放授權）或驗證標頭。結果不確定時會記錄為 `unknown` 且**絕不自動重試**。
- **檔案傳輸中介（Transfer Broker）：** 沙箱提出來源與目的路徑；主機檢查路徑限制、清單、大小上限與覆寫核准後，再以主機持有的 **SSH**（Secure Shell）憑證透過 **SFTP**（SSH 檔案傳輸協定）搬移檔案。

### 域 2：代理沙箱（`NVIDIA/OpenShell`）

沙箱內部以 **NVIDIA OpenShell** 強制套用檔案系統、程序與網路外連白名單（Egress Allowlist），執行基於 Pydantic AI 的 `noca-agent`（`python -m noca_agent`）。沙箱**絕不持有**模型 API 金鑰、工具 OAuth 權杖或目標主機 SSH 憑證。原生多角色代理迴圈包含：

1. **Planner（規劃器）：** 將使用者目標拆解為帶明確需求的型別化任務圖（Typed Task Graph）。
2. **Executors（執行器，三種資源隔離配置）：**
   - `computer_use` — 保留桌面、終端機與工作區（截圖、無障礙樹、滑鼠鍵盤、檔案傳輸）。
   - `browser_use` — 保留桌面（Chromium 導覽、分頁、頁面狀態、索引元素、剪貼簿、下載）。
   - `terminal_use` — 保留終端機與工作區（Shell 指令、檔案操作、本地任務指令）。
3. **Assessor（評估器）：** 根據已記錄的證據逐項評估需求是否達成（與規劃器共用模型設定）。

### 域 3：目標機器（託管 VM 或 BYOVM）

目標機器可以是託管的 Multipass Ubuntu 24.04 複製映像（`noca-vm-base`，每台複製機都會輪換 SSH、**VNC**（Virtual Network Computing，虛擬網路運算）與服務憑證），或是透過 SSH 註冊的 **BYOVM**（自備虛擬機，Bring Your Own VM）。控制器套件以 **Ed25519** 橢圓曲線數位簽章封裝（`noca-service-package-manifest+jws`，JSON Web Signature），Linux 預設安裝於 `/opt/noca/services`（macOS 為 `~/.noca/services`，Windows 為 `<TEMP>/noca-services`）：

- **電腦控制器（`:8000`）：** 將操作綁定至保留的 `state_id` 與視覺／語意目標；在受理與租約階段檢查世代／紀元計數，派發前執行即時預檢（視窗焦點、幾何位置與遮擋狀態）。
- **瀏覽器控制器（`:8001`）：** 綁定至 `session_id`、作用中分頁與元素索引；無法解析的索引直接拒絕。*（論文備註：網頁 **DOM**（Document Object Model，文件物件模型）本身未做版本控制。）*
- **終端機控制器（`:8002`）：** 綁定指令與檔案參數，並以 `operation_id` 追蹤非同步作業。*（無過期檢查，直接對當前 Shell 狀態執行。）*

---

## 3. 五大確定性安全控制

NVIDIA Research 部落格與論文在威脅模型中明確假設：**代理沙箱可能因提示詞注入或惡意內容而完全淪陷**，並據此設計五項確定性控制。

<figure class="fig">
  <img src="/images/nvidia-noca/fig01-five-controls.zh-hant.svg" alt="NOCA 五大確定性安全控制對應三域架構圖：操作者主機、OpenShell 沙箱與目標 VM" width="600" height="840" loading="lazy" />
  <figcaption>圖 2 — NOCA 五項安全控制在三個信任域的對應關係：操作者主機負責權限分離與精確呼叫核准，OpenShell 沙箱負責對帳不重放與證據門控完工，目標 VM 則執行觀測綁定動作。</figcaption>
</figure>

1. **權限分離（Separation of Authority）：** 主機密鑰絕不進入沙箱；中繼工具呼叫與核准都綁定精確參數，沙箱僅能連線至已配對目標的控制器與宣告的外連白名單。
2. **觀測綁定動作（Observation-Bound Actions）：** 透過**樂觀併發控制（Optimistic Concurrency Control）**——源自資料庫的版本驗證模式，唯有執行當下的版本仍與先前觀測一致才允許寫入——緩解 **TOCTOU**（檢查到使用間的競態條件，Time-of-Check to Time-of-Use）。每次桌面觀測都帶有 `state_id`、世代與紀元編號；若視窗焦點、幾何位置或遮擋在派發前改變，`:8000` 會拒絕該操作並要求重新觀測。
3. **對帳而非重放（Reconciliation Instead of Replay）：** 批次中的每一步在派發前都會先寫入資料庫檢查點。許多介面操作（點擊、付款、寄信）先天不具**冪等性（Idempotency）**——重複執行可能產生重複副作用——因此在遭遇中斷後，執行期會把結果不明的動作標記為未解決，改以重新觀測或人工確認進行對帳，而非盲目重放。
4. **精確呼叫核准（Exact-Call Approvals）：** 人工核准嚴格綁定至特定的工具呼叫與參數；若是桌面操作，還會一併綁定觀測當下的 `state_id`。若恢復執行時目標狀態已變動，待審核的核准會自動失效；主機中繼的工具核准則僅限單次使用。
5. **證據門控完工（Evidence-Gated Completion）：** 唯有所有已滿足的計畫需求都引用了合格且已記錄的觀測證據（截圖、頁面狀態或指令輸出），且沒有任何未解決的動作時，執行期才會接受任務完工。

### 安全量測配置與誠實限制

<figure class="fig">
  <img src="/images/nvidia-noca/official-fig02-measurement.avif" alt="NVIDIA Research 官方 NOCA 安全量測架構圖，呈現主機、沙箱與目標端的控制邊界驗證" width="1200" height="331" loading="lazy" />
  <figcaption>圖 3 — NVIDIA Research 官方安全量測配置圖，驗證沙箱內代理提議與目標端實際執行之間的強制邊界。來源：<a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a>。</figcaption>
</figure>

NVIDIA 在論文與部落格中坦率區分「確定性程式碼能保證的事」與「仍屬於模型判斷或未版本化的部分」：

- **引用資格 vs. 語意證明：** 在控制項 5 下，執行期只驗證「所引用的觀測 ID 是否合格且真實記錄」；至於該張截圖在*語意上是否真的證明了需求達成*，仍取決於 LLM 評估器的判斷。
- **各控制器版本化強度不同：** 樂觀併發檢查（`state_id`、世代、紀元與焦點／幾何／遮擋預檢）完整保護 `:8000` 桌面控制器；`:8001` 瀏覽器控制器僅驗證元素索引是否可解析而非整個頁面版本；`:8002` 終端機控制器則無過期檢查。
- **入口模式保證差異（論文表 8）：** 只有 **Native** 原生代理迴圈具備全部八項安全屬性與原生人工核准；**Lite** 模式（不含模型迴圈的直接呼叫）、**Codex** 框架與直接 HTTPS 請求都會折衷部分屬性。

| 安全屬性（論文表 8） | Native | Lite | Codex | Direct Request |
| --- | :---: | :---: | :---: | :---: |
| P1. 主機憑證不進沙箱 | Yes | Yes | Yes（無工具中繼） | — |
| P2. 中繼完整性 | Yes | — | — | — |
| P3. 僅限已配對目標 | Yes | Yes | Yes | — |
| P4. 外連白名單 | Yes | Yes | Yes | — |
| P5. 對等端身分驗證 | Yes | Yes | Bearer token | Bearer token |
| P6. 已驗證產物 | 映像與控制器 | 映像與控制器 | 僅控制器 | 控制器（若經 CLI） |
| P7. 拒絕過期動作／不重放 | 兩者皆有 | 拒絕過期；回報不明 | 拒絕過期 | 拒絕過期 |
| P8. 證據門控完工 | Yes | No | No | No |
| 原生人工核准 | Yes | None | None | None |

*備註：* **Bearer token**（持有者權杖）是一種「誰持有誰就能存取」的憑證，不會將請求綁定至特定的對等端憑證。

---

## 4. 平台支援與官方快速開始指令

NOCA 主機支援 **Linux**（`amd64` / `arm64`）、**Apple Silicon macOS**（Colima + Multipass + Cosign）以及透過 **WSL2**（Windows Subsystem for Linux 2）的 **Windows**（需啟用 `systemd` 與 Linux Docker 引擎，並以 `byovm` 透過 SSH 註冊外部 Ubuntu X11 桌面）。目標控制器支援 Linux（`amd64`、`arm64`）、macOS（`arm64`）與 Windows（`amd64`）。主機先決條件包含 Docker、Cosign（驗證映像簽章）、Multipass（Linux/macOS 託管 VM）、`lsof`、`curl`、`tar` 與 `sha256sum`。

```bash
# 1. 安裝 CLI（替換為對應發布標籤，例如 v0.0.1 或 v0.0.2）
NOCA_TAG=v0.0.2
curl -fsSL "https://github.com/NVIDIA/NOCA/releases/download/$NOCA_TAG/install.sh" | NOCA_INSTALL_VERSION="$NOCA_TAG" sh
export PATH="$HOME/.local/bin:$PATH"
noca version

# 2. 設定 Linux 憑證庫（macOS 可略過）並啟動 OpenShell 閘道
noca credentials configure --backend secret-service
noca credentials doctor
noca gateway start
noca gateway status

# 3. 設定模型供應商與邏輯路由
noca router provider create --name docs-nvidia --type nvidia \
  --base-url https://integrate.api.nvidia.com --from-existing
noca router route add --alias noca/planning --provider docs-nvidia --model "$PLANNING_MODEL" --timeout 600
noca router route add --alias noca/general --provider docs-nvidia --model "$GENERAL_MODEL" --timeout 600
noca router start

# 4. 建立 Ubuntu 24.04 桌面目標（BYOVM/WSL2 改用 `noca vm add --service-tag "$NOCA_TAG"`）
noca vm create --service-tag "$NOCA_TAG"
noca vm list

# 5. 建立並配對 OpenShell 代理沙箱
noca sandbox create --name docs-native --base-tag "$NOCA_TAG" --pull-policy always
noca sandbox link docs-native "$TARGET_VM"
noca router probe docs-native

# 6. 執行並檢查持久化任務
noca task start docs-native --task-id docs-screenshot-1 \
  --query 'Take a screenshot of the current desktop and describe what is visible.'
noca task status docs-native --task-id docs-screenshot-1
noca task events docs-native --task-id docs-screenshot-1 --after 0
```

其餘常用生命週期指令（論文表 23）包括 `noca task pause`、`noca task stop`、`noca task respond`（回覆或核准特定請求 ID）、`noca task inject`（中途補充指示）與 `noca task result`。

---

## 5. 官方單次嘗試基準測試完整成績

NOCA 公布的所有基準測試皆採用**每題單次嘗試（1 attempt per task），不使用 Best-of-N 挑優**（Best-of-N 指對同一題多次抽樣並取最高分，往往會高估真實單次執行的表現）。

<figure class="fig">
  <img src="/images/nvidia-noca/fig02-official-benchmarks.zh-hant.svg" alt="NOCA 在 OSWorld 1.0、OSWorld 2.1、WebArena-Verified、MyPCBench 與 WeaveBench 五大基準測試的單次嘗試橫條圖" width="600" height="716" loading="lazy" />
  <figcaption>圖 4 — NOCA 在五大電腦操作與代理基準測試的官方單次嘗試成績總覽（論文表 11–17）。深色條代表 NOCA 主要指標，淺灰條代表平均部分得分，中灰條代表已公開基線。</figcaption>
</figure>

### 五大測試套件總覽

| 基準測試 | 模型 | 題數 | 指標 | 成績 |
| --- | --- | ---: | --- | ---: |
| **OSWorld 1.0** | Claude Opus 5.5 | 360 | 完全成功（平均部分得分） | **88.1% (90.8%)** |
| **OSWorld 2.1** | Claude Opus 5.5 | 108 | 完全成功（平均部分得分） | **44.4% (83.0%)** |
| **WebArena-Verified** | Claude Opus 5.5 | 678 / 812 | 通過率 | **76.4%** |
| **MyPCBench** | Claude Opus 4.8 | 184 | 完美任務率 | **63.6%** (117/184) |
| **MyPCBench** | GPT-5.6-sol | 184 | 完美任務率 | **60.3%** (111/184) |
| **WeaveBench** | Claude Opus 4.7 | 114 | 通過率（score >= 0.80） | **42.1%**（平均 0.666） |

### OSWorld 1.0 各領域明細（論文表 11 — Claude Opus 5.5，360 題）

| 領域 | 題數 | 完全成功 | 平均部分得分 |
| --- | ---: | ---: | ---: |
| Chrome | 45 | 37 | 84.3% |
| GIMP | 26 | 26 | **100.0%** |
| LibreOffice Calc | 47 | 46 | 97.9% |
| LibreOffice Impress | 47 | 41 | 89.3% |
| LibreOffice Writer | 23 | 21 | 95.6% |
| 多應用程式協作（Multiple applications） | 93 | 74 | 86.1% |
| 作業系統（Operating system） | 24 | 23 | 95.8% |
| Thunderbird | 15 | 12 | 80.0% |
| VLC | 17 | 16 | 99.9% |
| VS Code | 23 | 21 | 91.3% |
| **總計** | **360** | **317** | **90.8%** |

### OSWorld 2.1 各類別明細（論文表 12 — Claude Opus 5.5，108 題；複選標籤）

由於 OSWorld 2.1 單題可具備多個標籤，各列題數加總大於 108。值得留意的是**平均部分得分（83.0%）**與**完全成功（44.4%）**之間存在明顯落差，顯示長程驗證（如教學跟隨與人機協作）仍有嚴格門檻。

| 類別 | 題數 | 完全成功 | 平均部分得分 |
| --- | ---: | ---: | ---: |
| 串流互動（Streaming interaction） | 6 | 4 | 76.4% |
| 隱式狀態推論（Implicit state inference） | 43 | 21 | 83.4% |
| 動態環境（Dynamic environment） | 10 | 5 | 78.1% |
| 視覺或空間精度（Visual or spatial precision） | 45 | 22 | 83.5% |
| 多項目狀態追蹤（Multi-item state tracking） | 43 | 19 | 85.5% |
| 衝突消歧（Conflict disambiguation） | 39 | 16 | 78.8% |
| 多模態編輯（Multimodal editing） | 30 | 13 | 85.8% |
| 跨來源推理（Cross-source reasoning） | 46 | 16 | 81.3% |
| 教學跟隨（Tutorial following） | 22 | 7 | 69.3% |
| 人機協作（Human in the loop） | 6 | 1 | 78.7% |

### WebArena-Verified 比較（論文表 13）

| 系統 | 題數 | 成功率 |
| --- | ---: | ---: |
| **NOCA（Opus 5.5）** | 678 | **76.4%** |
| NorthCUA-Pro | 812 | 73.9% |
| Kimi-K3 | 812 | 71.6% |
| GPT-6 Astra | 812 | 71.6% |
| Claude Opus 5.5 | 812 | 70.3% |

*評測說明：* NOCA 實際執行了 812 題中的 **678 題**，其餘基線數字引自 NorthCUA 技術報告，比較百分比時應留意題目覆蓋範圍的差異。

### MyPCBench 比較與子集明細（論文表 14、15 — 184 題）

| 系統 | 完美任務數 | 完美任務率 |
| --- | ---: | ---: |
| **NOCA（Opus 4.8）** | **117** | **63.6%** |
| 自報 Opus 4.8 成績 | 114 | 62.0% |
| **NOCA（GPT-5.6-sol）** | **111** | **60.3%** |
| OpenAI CUA（GPT-5.6-sol） | 102 | 55.4% |

| 任務集合 | 題數 | GPT-5.6-sol | Opus 4.8 |
| --- | ---: | ---: | ---: |
| Aggregation（聚合） | 20 | 12 | 15 |
| Contradiction（矛盾處理） | 16 | 7 | 6 |
| Counterfactual（反事實） | 9 | 3 | 1 |
| Computer use only（純介面操作） | 20 | 19 | 13 |
| Hard applications（高難度應用） | 22 | 11 | 14 |
| Long horizon（長程任務） | 41 | 17 | 22 |
| Preference inference（偏好推論） | 11 | 5 | 7 |
| Retrieval（檢索） | 14 | 11 | 9 |
| Situated action（情境行動） | 31 | 26 | 30 |
| **總計** | **184** | **111** | **117** |

### WeaveBench 比較與領域明細（論文表 16、17 — 114 題）

WeaveBench 通過門檻為 **score >= 0.80**。在同樣使用 Opus 4.7 的條件下，NOCA 通過率略高於 Claude Code（42.1% vs. 41.2%），**平均分數則領先 0.134（0.666 vs. 0.532）**，優勢集中在設計（60.0% vs. 40.0%）、空間與 3D（41.7% vs. 33.3%）以及文件（52.9% vs. 47.1%）；Claude Code 則在網頁開發（53.3% vs. 40.0%）與 DevOps（50.0% vs. 41.7%）領先。

| 系統 | 通過率 | 平均分數 |
| --- | ---: | ---: |
| **NOCA（Opus 4.7）** | **42.1%** | **0.666** |
| Claude Code（Opus 4.7） | 41.2% | 0.532 |
| OpenClaw（Opus 4.7） | 35.1% | 0.482 |
| Hermes Agent（Opus 4.7） | 28.1% | 0.516 |
| Codex CLI（Opus 4.7） | 13.2% | 0.378 |
| Codex CLI（GPT-5.5） | 35.1% | 0.499 |

| 領域 | 題數 | NOCA | Claude Code |
| --- | ---: | ---: | ---: |
| Desktop（桌面） | 18 | 55.6% | 55.6% |
| Documents（文件） | 17 | 52.9% | 47.1% |
| Games（遊戲） | 17 | 23.5% | 23.5% |
| Web development（網頁開發） | 15 | 40.0% | 53.3% |
| Data analysis（資料分析） | 13 | 23.1% | 23.1% |
| DevOps | 12 | 41.7% | 50.0% |
| Spatial and 3D（空間與 3D） | 12 | 41.7% | 33.3% |
| Design（設計） | 10 | 60.0% | 40.0% |
| **總計** | **114** | **42.1%** | **41.2%** |

### 關鍵評測組態（論文表 24）

| 基準測試 | 執行日期 (2026) | Commit / 配置 | 技能與觀測 | 評審／評估器 | 步數／時間上限 |
| --- | --- | --- | --- | --- | --- |
| **OSWorld 1.0** | 11 月 10 日 | `agent_2.0_thinking` (`eecbee7`) | 17 項技能；Opus 5.5（1M 上下文） | 規則式評估器 | 100 次預測 / 15h（併發 12） |
| **OSWorld 2.1** | 11 月 19 日 | `agent_updates_skills` (`b0b5351`) | 17 項技能；Opus 5.5 | 評審 Opus 4.5、模擬使用者 GPT-4.1 | 500 次預測 / 15h（併發 12） |
| **WebArena-Verified** | 12 月 1 日 | `ac367dc` | 無技能；瀏覽器 + 截圖 + 無障礙樹 | 無 LLM 評審 | 500 次預測 |
| **MyPCBench** | 12 月 4–5 日 | `fd8af29` / `33db2c4` | 無技能；無無障礙樹 | 評審 Gemini 3.1 Flash-Lite | 300 步 |
| **WeaveBench** | 12 月 7 日 | `33db2c4` | 無技能；Opus 4.7 | 評審 GPT-5 | 200 步 / 1h |

---

## 6. 工程重點小結

1. **安全邊界應落在執行期架構，而非系統提示詞。** 假設 OpenShell 沙箱隨時可能被攻破，將憑證、核准與工具派發全數留在操作者主機，能從根本消除憑證外洩風險。
2. **過期 GUI（圖形使用者介面）操作本質上是併發問題。** 借鏡資料庫的樂觀併發控制（`state_id`、世代、紀元），讓桌面 TOCTOU 競態變得可偵測且可恢復；同時別忘了 `:8001` 瀏覽器與 `:8002` 終端機目前尚未享有同等的版本化保證。
3. **解讀基準成績要連同條件一起看。** NOCA 在無 Best-of-N 挑優下取得 OSWorld 1.0 完全成功 88.1%、WeaveBench 平均分領先 Claude Code 0.134 等亮眼成績；但也應留意 WebArena-Verified 僅涵蓋 678/812 題、OSWorld 1.0/2.1 使用了 17 項技能（後續套件則未啟用），且 OSWorld 2.1 的部分得分（83.0%）與完全成功（44.4%）之間仍有明顯鴻溝。

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://github.com/NVIDIA/NOCA" target="_blank" rel="noopener noreferrer">NVIDIA/NOCA (GitHub)</a> · <a href="https://github.com/NVIDIA/NOCA/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 License</a> · <a href="https://arxiv.org/abs/2612.29645" target="_blank" rel="noopener noreferrer">NVIDIA-Labs Open Computer Agent (NOCA): Secure, Scalable Computer Use (arXiv Abstract)</a> · <a href="https://arxiv.org/html/2612.29645v1" target="_blank" rel="noopener noreferrer">arXiv HTML (2612.29645v1)</a> · <a href="https://arxiv.org/pdf/2612.29645" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a> · <a href="https://docs.nvidia.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">Official Docs Overview</a> · <a href="https://docs.nvidia.com/noca/docs/quickstart" target="_blank" rel="noopener noreferrer">Official Quickstart</a> · <a href="https://nvidia-noca.docs.buildwithfern.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">Fern Docs Mirror</a> · <a href="https://github.com/NVIDIA/OpenShell" target="_blank" rel="noopener noreferrer">NVIDIA/OpenShell (GitHub)</a></p>
