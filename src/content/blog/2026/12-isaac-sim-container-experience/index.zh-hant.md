---
title: "Isaac Sim 容器安裝體驗"
description: "紀錄在 Vast.ai 單卡 RTX 5090（$0.562–$0.688/hr）上部署 nvcr.io/nvidia/isaac-sim:6.0.1 容器的完整流程：從 Template 參數、NAT 連接埠對映（49100/tcp 與 47998/udp）、Isaac Sim WebRTC Streaming Client 2.0.0 連線，到實測 59.99 FPS 的 1X Neo 人形機器人即時視口與 6.0.1 / 6.1.0 版本差異。"
pubDate: 2026-12-21T01:30:00+08:00
category: "AI Systems"
tags: ["NVIDIA", "Isaac Sim", "Docker", "Vast.ai", "WebRTC", "RTX 5090", "Robotics", "Physical AI", "Simulation", "Headless"]
keywords: ["Isaac Sim 容器安裝", "nvcr.io/nvidia/isaac-sim", "Vast.ai RTX 5090", "WebRTC Streaming Client 2.0.0", "49100/tcp", "47998/udp", "runheadless.sh", "Physical AI", "Omniverse", "1X Neo"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Isaac Sim 容器安裝體驗文章封面，呈現雲端 RTX 5090 執行 Isaac Sim 6.0.1 並透過 WebRTC 即時串流 1X Neo 人形機器人模擬畫面"
---

想在本地工作站以外快速建立一套可重現、用完即毀的 **NVIDIA Isaac Sim** 模擬環境，最務實的做法是將官方 Docker 映像部署到具備硬體編碼器（**NVENC**）的雲端 GPU 實例，再透過 **WebRTC** 即時串流回本機操作視口。本文完整紀錄在 **Vast.ai** 單張 **RTX 5090**（實測市場價約 **&#36;0.562–&#36;0.688/hr**）上部署 `nvcr.io/nvidia/isaac-sim:6.0.1` 的實戰經驗，涵蓋 Template 參數、NAT 連接埠對映（`49100/tcp` 與 `47998/udp`）、`Isaac Sim WebRTC Streaming Client 2.0.0` 下載連線，以及成功以 **59.99 FPS** 驅動 **1X Neo** 人形機器人場景的效能與安全性筆記。

若是第一次接觸 Physical AI 或想對照世界模型與物理模擬的分工，可以先搭配閱讀站內另一篇筆記：[NVIDIA Cosmos 3 世界模型實戰筆記](/zh-hant/blog/2026/12-nvidia-cosmos3-course-experience/)；本文則專注於把底層的 **Isaac Sim** 模擬引擎穩定跑在雲端容器裡。

<p class="mfig-source-note"><strong>核心官方來源與文件：</strong>本文環境配置、映像參數、連線埠規範與版本差異皆對照 NVIDIA 與 Vast.ai 官方文件：<a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/download.html">Download Isaac Sim 6.1.0</a>、<a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/download.html">Download Isaac Sim 6.0.1</a>、<a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/install_container.html">Container Installation (6.1.0)</a>、<a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/install_container.html">Container Installation (6.0.1)</a>、<a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/manual_livestream_clients.html">Livestream Clients (6.1.0)</a>、<a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/requirements.html">System Requirements (6.1.0)</a>、<a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/overview/release_notes.html">Isaac Sim 6.0.1 Release Notes</a>、<a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/overview/release_notes.html">Isaac Sim 6.1.0 Release Notes</a>、<a href="https://catalog.ngc.nvidia.com/orgs/nvidia/containers/isaac-sim">NVIDIA NGC Catalog — Isaac Sim Container</a>、<a href="https://github.com/isaac-sim/IsaacSim">Isaac Sim GitHub Repository</a> 與 <a href="https://docs.vast.ai/guides/get-started">Vast.ai Documentation</a>。</p>

---

## 一、建立 Vast.ai 容器 Template 與完整配置參數

在 Vast.ai 租用 GPU 之前，建議先建立一組專屬的 **Template**，把映像標籤、授權環境變數、WebRTC 連接埠、磁碟空間與硬體篩選條件一次固定下來。這樣後續無論是更換主機、重建實例，或是改用 CLI 自動化腳本，都不必每次手動檢查 Docker 參數。

<figure class="fig">
  <img src="/images/isaac-sim-container/01-vastai-template-config.avif" alt="Vast.ai 建立 Isaac Sim 6.0.1 容器 Template 的設定畫面，包含 Image Path、Docker Options、Interactive shell server、tail -f /dev/null 啟動指令與 Extra Filters" width="1552" height="890" loading="lazy" />
  <figcaption><b>FIG 01</b> — Vast.ai 的 <code>Isaac Sim 6.0.1</code> Template 配置畫面：一次鎖定 <code>nvcr.io/nvidia/isaac-sim:6.0.1</code>、<code>ACCEPT_EULA=Y</code>、<code>PRIVACY_CONSENT=Y</code>、WebRTC 雙埠對映與 100 GB 磁碟空間。</figcaption>
</figure>

以下為本次實測驗證可用的完整容器配置參數：

| 參數項目 | 設定值 | 說明 |
| --- | --- | --- |
| **Template Name / Description** | `Isaac Sim 6.0.1` | 用於區分映像版本的 Template 名稱與描述 |
| **Image Path:Tag** | `nvcr.io/nvidia/isaac-sim:6.0.1` | NVIDIA NGC 官方映像（Version Tag `6.0.1`） |
| **Docker Repository Auth** | 留空 | 可匿名拉取，免 NGC key |
| **Visibility** | `Private` | 僅個人帳號可見，方便自行維護與調整 |
| **Docker Options** | `-e ACCEPT_EULA=Y -e PRIVACY_CONSENT=Y -p 49100:49100/tcp -p 47998:47998/udp` | 同意授權並曝露 WebRTC 信令與影音串流埠 |
| **Ports** | `49100` (TCP), `47998` (UDP) | `49100/tcp` 負責連線信令，`47998/udp` 負責影像串流 |
| **Env Vars** | `ACCEPT_EULA=Y`, `PRIVACY_CONSENT=Y` | 無頭容器啟動前必備的授權與隱私同意旗標 |
| **Launch Mode** | Interactive shell server, SSH (`Use direct SSH connection`) | 啟用直連 SSH 以便遠端登入與診斷 |
| **On-start Script** | `tail -f /dev/null` | 維持容器存活，方便登入檢查 GPU 與連接埠後再啟動 |
| **Extra Filters** | `cpu_arch=amd64 cuda_max_good>=12.4 compute_cap>=750` | 排除不相容架構與過舊的驅動／運算能力節點 |
| **Disk Space** | `100 GB` | 映像檔本體 20GB+，加上解壓、Shader Cache 與 USD 資產空間 |

### 相比預設範本修改的地方（Diff vs. Default Vast.ai Template）

從 Vast.ai 預設範本改建時，建議逐項核對以下差異：

- **移除不適用的通用 port 與變數**：刪除 `1111` / `6006` / `8080` / `8384` / `10100` / `10200` / 無效的 `72299`，以及 `OPEN_BUTTON_*` / `JUPYTER_DIR` / `DATA_DIRECTORY` / `PORTAL_CONFIG`。
- **`Disk Space`**：由 `16 GB` 拉高到 `100 GB`（避免拉取 20GB+ 映像與解壓時空間不足）。
- **`Launch Mode`**：由 `Jupyter` 改為 `Interactive shell server, SSH`。
- **`On-start Script`**：由 `entrypoint.sh` 改為 `tail -f /dev/null`。
- **`Extra Filters`**：移除 `arm64`，鎖定 `cpu_arch=amd64`（官方不支援 `aarch64` livestreaming）。

### 為什麼 On-start Script 要寫 `tail -f /dev/null`？

在雲端租卡環境裡，直接把 `./runheadless.sh` 塞進 `onstart-cmd` 雖然看似省事，但實務上往往會遇到三個痛點：
1. 若公網 IP 或外層連接埠對映尚未確認，串流程序起來後外部仍連不進去。
2. 第一次啟動時的著色器編譯（Shader Compilation）與資產下載耗時較長，若發生錯誤會導致容器不斷重啟。
3. 使用 `tail -f /dev/null` 可以讓容器以最小資源消耗穩定待機，你透過 SSH 登入後，就能先跑 `nvidia-smi`、確認外部埠對映與磁碟空間，再用可控的方式手動啟動 `./runheadless.sh`。

### 對應的 Vast.ai CLI 建立指令

如果習慣直接用終端機腳本部署，只要替換 `<OFFER_ID>`，就能用同一組參數快速建立實例：

```bash
vastai create instance <OFFER_ID> --image nvcr.io/nvidia/isaac-sim:6.0.1 --env '-e ACCEPT_EULA=Y -e PRIVACY_CONSENT=Y -p 49100:49100/tcp -p 47998:47998/udp' --onstart-cmd 'tail -f /dev/null' --disk 100 --ssh --direct
```

---

## 二、遠端串流拓撲與 NAT 連接埠對映

部署 Isaac Sim 無頭容器最常卡關的環節不是顯卡驅動，而是 **WebRTC 穿透 NAT 的連接埠規劃**。在預設直連架構中，本機客戶端需要同時與雲端實例溝通兩組通道：`49100/tcp` 處理信令交握（Signaling），`47998/udp` 傳送即時壓縮後的 H.264/HEVC 畫面串流。

<figure class="fig">
  <img src="/images/isaac-sim-container/fig01-vastai-webrtc-port-flow.svg" alt="Vast.ai NAT 連接埠對映與 Isaac Sim WebRTC 串流架構圖，標示本機 WebRTC Client、SSH 22/tcp、信令埠 49100/tcp 與影像串流埠 47998/udp 的對應關係" width="1200" height="480" loading="lazy" />
  <figcaption><b>FIG 02</b> — 遠端串流與 NAT 連接埠對映拓撲：Vast.ai 會將容器內部的 <code>22/tcp</code>、<code>47998/udp</code> 與 <code>49100/tcp</code> 動態對應到獨立的外部連接埠，本機客戶端與容器啟動參數都必須對齊這組關係。</figcaption>
</figure>

這裡有一個極為關鍵的雲端硬體限制：**Isaac Sim 的 WebRTC 串流依賴 NVIDIA 硬體視訊編碼器（NVENC）**。根據官方 [System Requirements (6.1.0)](https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/requirements.html) 與 [Container Installation (6.1.0)](https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/install_container.html) 說明，像 **A100** 這類資料中心純算力卡**並不支援 NVENC**，因此無法用於遠端即時串流。相較之下，具備最新一代 NVENC 與 **32 GB VRAM** 的 **RTX 5090**，無論在價格還是串流體驗上都更適合這類機器人模擬開發工作流。

---

## 三、GPU 選型與每小時成本比較（為何選 RTX 5090）

套用 `cpu_arch=amd64 cuda_max_good>=12.4 compute_cap>=750` 篩選條件並進入 Vast.ai 的 Search 頁面後，可以直接對比當下可用的單卡節點費率。

<figure class="fig">
  <img src="/images/isaac-sim-container/02-vastai-select-rtx5090.avif" alt="Vast.ai GPU 搜尋頁面截圖，顯示 RTX 5090 單卡費率約為 $0.562/hr，而 RTX PRO 6000 約在 $1.335 至 $1.457/hr 之間" width="1600" height="791" loading="lazy" />
  <figcaption><b>FIG 03</b> — Vast.ai 節點篩選畫面：本次實測選用單張 <b>RTX 5090</b>（畫面可見最低約 <b>$0.562/hr</b>），同頁面的 <b>RTX PRO 6000</b> 則落在 <b>&#36;1.335–&#36;1.457/hr</b>。</figcaption>
</figure>

在同樣只需要單人開發與即時模擬視口的情境下，**RTX 5090（約 &#36;0.562–&#36;0.688/hr）** 的每小時成本不到 RTX PRO 6000 的一半，而且實測載入 `1X Neo` 人形機器人場景時顯存使用率遠未逼近上限。挑選節點時，建議同時核對以下硬體與環境門檻：

- **必須同時具備 RT Core + NVENC**：推薦 **`RTX 5090` / `RTX 4090` / `RTX 3090` / `RTX A6000` / `L40S`**（VRAM ≥ 24 GB）。
- **避開不支援即時串流的卡型**：**`A100` / `H100`**（無 RT Core / NVENC）與 **`L4`**（非 RTX）。
- **網路頻寬**：建議 **`≥ 200 Mbps`**，以維持 WebRTC 畫面流暢與拉取大型映像的速度。
- **Isaac Sim 版本門檻**：務必使用 **`5.0+`**（舊版 `4.5.0` 在公網環境容易出現白畫面）。

以下將成本差異與映像／客戶端版本對齊關係整理成一張速覽圖：

<figure class="fig">
  <img src="/images/isaac-sim-container/fig02-version-and-cost-comparison.svg" alt="GPU 每小時成本比較與 Isaac Sim 6.0.1 / 6.1.0 及 WebRTC Streaming Client 2.0.0 版本對齊圖" width="1200" height="420" loading="lazy" />
  <figcaption><b>FIG 04</b> — GPU 每小時費率對比與版本對齊總覽：RTX 5090 在性價比與 NVENC 串流支援度之間取得最佳平衡，且 <code>WebRTC Streaming Client 2.0.0</code> 可直接連線至 <code>6.0.1</code> 容器。</figcaption>
</figure>

---

## 四、查詢實例的外部 IP 與 NAT 對映連接埠

容器建立並完成啟動後，在 Vast.ai 控制台點擊實例的 **IP & Port Info**，即可看到平台配發給這台容器的外部 IP 與對應連接埠清單。

<figure class="fig">
  <img src="/images/isaac-sim-container/03-vastai-port-mapping.avif" alt="Vast.ai IP & Port Info 彈出視窗，顯示 192.234.50.233:2909 對應 22/tcp、2957 對應 47998/udp、2962 對應 49100/tcp" width="1600" height="787" loading="lazy" />
  <figcaption><b>FIG 05</b> — Vast.ai 的 <b>IP &amp; Port Info</b> 視窗範例：<code>192.234.50.233:2909 -&gt; 22/tcp</code>（SSH）、<code>:2957 -&gt; 47998/udp</code>（WebRTC 影音串流）與 <code>:2962 -&gt; 49100/tcp</code>（WebRTC 信令）。<b>注意：</b>每次建立實例配發的 IP 與連接埠皆不同，請務必替換成你自己的數值。</figcaption>
</figure>

確認對映關係後，先透過外部 SSH 埠登入容器：

```bash
ssh -p 2909 root@192.234.50.233
```

進入容器後，根據 NVIDIA 官方 [Container Installation (6.1.0)](https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/install_container.html) 與 [Livestream Clients (6.1.0)](https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/manual_livestream_clients.html) 指南，建議先確認驅動版本，再**顯式帶入授權環境變數**並指定對外的 `publicEndpointAddress`、`--allow-root` 與信令埠：

```bash
# 1. 確認 GPU 與驅動版本（建議 >= 550）
nvidia-smi

# 2. 切換到安裝目錄並顯式帶入 EULA / 隱私同意變數啟動無頭串流
cd /isaac-sim
PUBLIC_IP=$(curl -s ifconfig.me)
ACCEPT_EULA=Y PRIVACY_CONSENT=Y ./runheadless.sh --allow-root \
  --/app/livestream/publicEndpointAddress=$PUBLIC_IP \
  --/app/livestream/port=49100
```

> **啟動與環境變數實務提醒：**
> - **顯式前置 `ACCEPT_EULA=Y PRIVACY_CONSENT=Y`**：Vast.ai 的 SSH / `tmux` login shell 不一定會繼承 Docker `-e` 設定的環境變數，直接執行 `./runheadless.sh` 容易中斷。
> - **驅動版本檢查**：若遇到驅動版本為 `535.255+` 但啟動時報錯，可額外加上 `--/rtx/verifyDriverVersion/enabled=false` 略過檢查。
> - **首次編譯等待時間**：第一次啟動需要編譯 shader，約需 **3–5 分鐘**；務必看到終端機輸出 **`Isaac Sim Full Streaming App is loaded.`** 才代表串流服務正式就緒。

> **雲端平台連接埠轉譯提示：** 如果你使用的雲端供應商像 Vast.ai 一樣把內部埠重新對映到隨機外部埠（例如上圖的 `2962 -> 49100/tcp`、`2957 -> 47998/udp`），在設定連線參數或排查黑畫面問題時，務必核對實際對外曝露的埠號。此外，官方容器文件也提供以下三個環境變數，可在需要調整預設連接埠綁定時覆寫：
> - `ISAACSIM_SIGNAL_PORT`（覆寫預設信令埠 `49100/tcp`）
> - `ISAACSIM_STREAM_PORT`（覆寫預設影音串流埠 `47998/udp`）
> - `WEB_VIEWER_PORT`（若啟用網頁檢視器模式時的連接埠）

---

## 五、下載 WebRTC Streaming Client 2.0.0

伺服器端就緒後，本機端需要安裝對應的 **Isaac Sim WebRTC Streaming Client**。前往官方文件頁面 [Download Isaac Sim 6.1.0](https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/download.html)（若要對照舊版檔案亦可檢視 [Download Isaac Sim 6.0.1](https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/download.html)），在 **Isaac Sim WebRTC Streaming Client** 區塊即可找到 **2.0.0**（2026 年 6 月發布）的跨平台安裝檔。

<figure class="fig">
  <img src="/images/isaac-sim-container/04-webrtc-client-download.avif" alt="NVIDIA 官方文件 Download Isaac Sim 6.1.0 下載列表，包含 Isaac Sim 6.1.0 與 WebRTC Streaming Client 2.0.0 的各作業系統下載連結" width="1600" height="805" loading="lazy" />
  <figcaption><b>FIG 06</b> — NVIDIA 官方下載頁面（<code>6.1.0/installation/download.html</code>）：提供 <b>Isaac Sim 6.1.0</b> 與 <b>WebRTC Streaming Client 2.0.0</b> 的下載項目。本機安裝 Client 2.0.0 後即可直接連線雲端的 <code>6.0.1</code> 容器。</figcaption>
</figure>

---

## 六、實測連線畫面：59.99 FPS 驅動 1X Neo 人形機器人

打開本機的 **Isaac Sim WebRTC Streaming Client 2.0.0**，填入雲端實例的對外 IP 與對應連線資訊後，即可順利載入完整視口。下圖為實際連線後的畫面截圖：

<figure class="fig">
  <img src="/images/isaac-sim-container/05-isaac-sim-webrtc-neo.avif" alt="Isaac Sim WebRTC Streaming Client 2.0.0 即時連線畫面，顯示 1X Neo 人形機器人位於 SimpleRoom 場景中，視口右上角標示 RTX Real-Time 2.0、1280x720、59.99 FPS、16.67 ms 與 RTX 5090 顯存狀態" width="1600" height="941" loading="lazy" />
  <figcaption><b>FIG 07</b> — 實測連線截圖：使用 <b>WebRTC Streaming Client 2.0.0</b> 遠端連線至 Vast.ai RTX 5090 上運行的 <code>isaac-sim:6.0.1</code>，即時渲染 <b>1X Neo</b> 人形機器人（<code>Neo.usd</code>）與 <b>Robot Inspector</b> 面板。</figcaption>
</figure>

從截圖中的 HUD 與右側 Stage 面板可以讀取到幾項非常實用的實測指標：

- **渲染模式與解析度**：`RTX - Real-Time 2.0`，解析度 `1280×720`。
- **即時影格率與延遲**：穩定跑滿 **`59.99 FPS`（`16.67 ms`）**，操作視角轉動與面板縮放都相當流暢。
- **GPU 顯存佔用（RTX 5090）**：僅使用 **`1.3 GiB`**，可用餘裕高達 **`26.3 GiB`**，對後續載入更複雜的工廠場景、多台機器人或感測器模擬（LiDAR、深度相機）還有充裕空間。
- **系統記憶體佔用（Process Memory）**：使用 **`6.8 GiB`**，剩餘可用 **`97.6 GiB`**。
- **測試場景與工具**：載入 **1X `Neo.usd`** 人形機器人（Stage 路徑 `/SimpleRoom/Towel_Room01_floor_bottom_218`），並同步開啟 **`Robot Inspector`** 檢視關節與資產狀態。
- **版本提醒橫幅**：視口右上角出現 **`NEW VERSION DETECTED`** 提示，代表官方已有更新版本（`6.1.0`）釋出，但不影響當前 `6.0.1` 容器與 `WebRTC Streaming Client 2.0.0` 的連線相容性。

---

## 七、Isaac Sim 6.0.1 與 6.1.0 關鍵差異對照

既然實測畫面已提示有新版釋出，這裡順手整理 [Isaac Sim 6.0.1 Release Notes](https://docs.isaacsim.omniverse.nvidia.com/6.0.1/overview/release_notes.html) 與 [Isaac Sim 6.1.0 Release Notes](https://docs.isaacsim.omniverse.nvidia.com/6.1.0/overview/release_notes.html) 的核心差異，方便決定後續專案是否要直接切換映像標籤：

| 比較項目 | Isaac Sim `6.0.1`（本次實測） | Isaac Sim `6.1.0`（2026 年 9 月發布） |
| --- | --- | --- |
| **核心更新主軸** | 基於 **Kit SDK 110.1.2**，重點包含 **NuRec**、**MobilityGen** 更新與資產轉換器（Asset Converters）改進 | 擴充開發效率與次世代物理後端升級 |
| **容器開發體驗** | 適合穩定重現既有場景與腳本 | 新增**容器內擴充套件存檔即熱重載（hot-reload on save）**，大幅縮短開發除錯循環 |
| **物理引擎與接觸模型** | 既有標準物理後端流程 | 導入 **Newton physics backend**，支援 **hydroelastic** 與 **SDF contacts** 接觸模型 |
| **系統識別與控制調參** | 需自行搭配外部調參腳本 | 新增實驗性 **System Identification** 與針對 **MJWarp** 的 **Gains Tuner** |
| **與 WebRTC Client 2.0.0 相容性** | 可正常連線串流（右上角會顯示 `NEW VERSION DETECTED`） | 原生對齊同世代文件與下載項目 |

若你的團隊正在追趕最新機器人模擬控制鏈（特別是 Newton 物理後端或 MJWarp 調參），後續新開 Template 時可以直接改用 `6.1.0`；若手上已有針對 `6.0.1` / `Kit SDK 110.1.2` 驗證過的資產或教學腳本，繼續固定在 `6.0.1` 也非常穩妥。

---

## 八、公網部署必讀：安全性與計費收尾檢查

在 Vast.ai 這類公網雲端平台上開放 `49100/tcp` 與 `47998/udp` 之前，務必留意 NVIDIA 官方文件中的明確警告：

> **安全性警示：** Isaac Sim 的預設串流端點**本身不包含內建的身份驗證（Authentication）與加密機制（Encryption）**。將串流埠直接裸露在公網 IP 上具有未經授權存取的風險。

建議的實務防護清單如下：
1. **限制來源 IP**：在防火牆或安全群組層級，只允許你自己的辦公／居家公網 IP 存取 `49100/tcp` 與 `47998/udp`。
2. **改走私網或加密通道**：生產或團隊共用環境應將串流端點置於 **VPN**、**SSH 隧道**或具備 **TLS** 的反向代理之後。
3. **省錢收尾 SOP（用完立即 Destroy）**：確認將自訂 USD、Log 或擴充套件同步回本地或物件儲存後，依序在串流畫面點選 **`File → Exit`** → 關閉本機 Client → 回到 Vast.ai 控制台按下 **Destroy**（**不是只停機**），避免 RTX 5090 持續佔用與計費。

---

## 九、實測踩坑紀錄（2026-12-21）

在穩定跑出 `6.0.1` 的 `59.99 FPS` 畫面之前，我們也先在另一台實例上實測過 `5.1.0` 映像並整理出幾個最容易卡關的細節，供後續排查對照。

**先前測試實例規格（Instance `66981751` / Host `584534`）：**
- **GPU 與驅動**：`1x RTX 5090`（`32,607 MiB` VRAM，Driver `595.91.07` / CUDA `13.2`）
- **CPU / RAM / Disk**：Xeon Gold 6530（16 vCPU）、RAM `32.2 GB`、Disk `100 GB`
- **網路與連接埠**：公網 IP `113.207.71.11`、開放 125 個 port、下載頻寬 `3077 Mbps`

實際遇到的四個踩坑點如下：

1. **SSH 連線時機**：實例在 `Loading...` 階段（Vast.ai 正在補裝 `openssh-server`，日誌可見如 `#7 Selecting previously unselected package libgdbm6t64:amd64`）時嘗試連線 SSH 會回傳 `Connection refused`；必須等狀態轉為 **`Running`** 再連入，且進入後預設跑在 **`tmux`** 內。
2. **EULA 環境變數未繼承**：進入 `tmux` 後直接執行 `./runheadless.sh`，會報錯 `Please accept the EULA above by setting the ACCEPT_EULA environment variable.`；改為在指令前顯式加上 `ACCEPT_EULA=Y PRIVACY_CONSENT=Y` 即可解決。
3. **Client 版本與檔案大小**：`5.1.0` 容器對應的是 **`WebRTC Streaming Client 1.1.5`**（約 **168–215 MB** 的輕量播放器，位於 `5.1.0/installation/download.html` 的 Latest Release 表，而非 `manual_livestream_clients.html`）；後來改用 `6.0.1` 容器後，直接搭配 **`2.0.0`** 即可連線。
4. **`5.1.0` + Driver `595.91.07` Segfault（改用 `6.0.1` 解法）**：在 `RTX 5090` + Driver `595.91.07` 環境下，`5.1.0` 啟動即觸發 **`Segmentation fault`**（backtrace 含 `libomni.hydra.rtx.plugin.so!+0x4459` / `librtx.scenedb.plugin.so`）。主因是 **`5.1.0` 官方驗證驅動為 `580.x`**，與 R595 驅動已知不相容；將 Template 升級為 **`nvcr.io/nvidia/isaac-sim:6.0.1`** 後即成功啟動並達成前述 **`59.99 FPS`** 實測畫面。

---

## 總結

透過 Vast.ai 的 **Template** 機制預先固化 `nvcr.io/nvidia/isaac-sim:6.0.1`、`ACCEPT_EULA=Y`、`PRIVACY_CONSENT=Y`、雙埠對映（`49100/tcp`、`47998/udp`）與 `tail -f /dev/null` 啟動策略，整套雲端模擬環境可以在幾分鐘內完成部署，並以每小時約 **&#36;0.562–&#36;0.688** 的 **RTX 5090** 成本跑出穩定 **59.99 FPS** 的即時人形機器人視口。對於需要彈性 GPU 算力、又不想在本地維護大型 Omniverse 環境的開發者來說，這是相當高效率且易於複製的工作流。

<p class="mfig-source-note"><strong>完整官方參考連結（Primary Sources）：</strong><a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/download.html">Download Isaac Sim 6.1.0</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/download.html">Download Isaac Sim 6.0.1</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/install_container.html">Container Installation (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/install_container.html">Container Installation (6.0.1)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/manual_livestream_clients.html">Livestream Clients (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/requirements.html">System Requirements (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/overview/release_notes.html">Isaac Sim 6.0.1 Release Notes</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/overview/release_notes.html">Isaac Sim 6.1.0 Release Notes</a> · <a href="https://catalog.ngc.nvidia.com/orgs/nvidia/containers/isaac-sim">NVIDIA NGC Catalog — Isaac Sim Container</a> · <a href="https://github.com/isaac-sim/IsaacSim">Isaac Sim GitHub Repository</a> · <a href="https://docs.vast.ai/guides/get-started">Vast.ai Documentation</a></p>
