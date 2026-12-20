---
title: "Xvfb（X Virtual Framebuffer）— 記憶體裡的隱形螢幕"
description: "深入解析 Xvfb 的運作原理、記憶體虛擬畫面緩衝區、DISPLAY=:99 與 Socket 機制、xvfb-run 實戰指令、Docker /dev/shm 踩坑與 Wayland / Headless 比較。"
pubDate: 2026-12-20T19:30:00+01:00
category: "Systems"
tags: ["Xvfb", "X11", "Linux", "虛擬顯示", "無頭測試", "CI-CD", "Docker", "Playwright", "AI Agents"]
keywords: ["Xvfb", "X Virtual Framebuffer", "虛擬畫面緩衝區", "X11", "X.Org", "xvfb-run", "虛擬顯示伺服器", "無頭 GUI 測試", "DISPLAY :99", "MIT-SHM", "llvmpipe", "GLX 軟體渲染", "xauth", "MIT-MAGIC-COOKIE-1", "xwd", "x11vnc", "xdotool", "Playwright CI", "Cypress CI", "Docker shm-size", "Wayland 無頭模式", "Xwayland", "Chromium headless", "電腦操作 AI Agent"]
featured: false
author: "Alex Trinity"
readTime: "7 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Xvfb（X Virtual Framebuffer）編輯封面：結合 X.Org 官方標誌與位於 Linux 記憶體中的單色虛擬畫面緩衝區示意"
---

# Xvfb（X Virtual Framebuffer）— 記憶體裡的隱形螢幕

在 **CI/CD**（持續整合／持續交付）環境開啟一台乾淨的 Linux 容器，試著啟動桌面程式、Electron 測試執行器或有頭瀏覽器，幾乎都會立刻看到這行熟悉的錯誤：`Cannot open display`。雲端主機與建置機器沒有接螢幕線、沒有實體顯示卡輸出，也沒有插上滑鼠，但數十年來的 **GUI**（圖形使用者介面）軟體仍預設系統裡有一台正在運作的 **X11**（X Window System 第 11 版）顯示伺服器。

這正是 **Xvfb**（**X Virtual Framebuffer**，X 虛擬畫面緩衝區）派上用場的地方。身為 **X.Org** 顯示伺服器家族的一員，Xvfb 實作了完整的 X11 協定，但它的螢幕並不存在於實體顯示器上，而是直接住進由 **RAM**（隨機存取記憶體）支撐的虛擬記憶體裡。所有 GUI 程式都能照常開啟視窗、繪製像素；而自動化測試、截圖管線與電腦操作 AI Agent，則能在幕後觀察、錄製並控制這面「隱形螢幕」。

<p class="mfig-source-note"><strong>原文與官方文件：</strong><a href="https://www.x.org/releases/current/doc/man/man1/Xvfb.1.xhtml" target="_blank" rel="noopener noreferrer">Xvfb(1) — virtual framebuffer X server for X Version 11</a> · <a href="https://www.x.org/releases/current/doc/man/man1/Xserver.1.xhtml" target="_blank" rel="noopener noreferrer">Xserver(1) — X Window System display server</a> · <a href="https://manpages.debian.org/bookworm/xvfb/xvfb-run.1.en.html" target="_blank" rel="noopener noreferrer">xvfb-run(1) — xvfb — Debian bookworm — Debian Manpages</a> · <a href="https://gitlab.freedesktop.org/xorg/xserver/-/tree/master/hw/vfb" target="_blank" rel="noopener noreferrer">X.Org X Server GitLab — hw/vfb/</a></p>

## 1. 什麼是 Xvfb？

依據官方 `Xvfb(1)` 手冊記載，Xvfb 由 **The Open Group, Inc.** 的 **David P. Wiggins** 於 X Consortium 時期開發，隨 **X11R6**（X11 第 6 版，1994 年 5 月）正式釋出，最初與 **Xnest** 一同收錄於標準 X 發行版，現今則維護於上游 `xorg-server` 原始碼庫的 `hw/vfb/` 目錄。它誕生時的目標很單純：讓 X 伺服器開發者不需找齊各式冷門顯示卡，就能測試不同的解析度與色深。

多年後，這個測試工具演變成 Linux 基礎設施的常客。由於 Xvfb 能運行於**沒有任何顯示硬體與實體輸入裝置**的機器上，它在記憶體中模擬了一塊單純的 **Framebuffer**（畫面緩衝區，用來存放螢幕上每個像素色彩值的連續記憶體區塊）。對 Qt、GTK、Tkinter、Java Swing、Electron 或 Chromium 而言，Xvfb 與實體螢幕幾乎沒有差別：

- **視窗、字型與事件機制一切如常：** 應用程式照樣建立視窗、查詢螢幕尺寸，並接收鍵盤與滑鼠事件。
- **不需要實體螢幕或 GPU：** 所有繪圖操作都直接寫入系統記憶體，而不會透過 **GPU**（圖形處理器）輸出到 **HDMI**（高畫質多媒體介面）或 **DisplayPort（DP）**。
- **現代開發流程每天都在用：** 除了背景批次渲染與舊型桌面軟體移植，Xvfb 更是 CI/CD 有頭瀏覽器測試與電腦操作 AI Agent 的標準沙盒桌面——讓代理程式安全地點擊、輸入與截圖，完全不會搶走你的實體游標。

<figure class="mfig-frame">
<img src="/images/xvfb-virtual-framebuffer/fig01-xvfb-architecture.zh-hant.svg" alt="架構圖：GUI 應用程式、瀏覽器與 AI Agent 透過本地 Unix Socket /tmp/.X11-unix/X99 連線至 Xvfb 伺服器，繪製於記憶體中的虛擬畫面緩衝區，並可由 xwd、ffmpeg、x11vnc 與 xdotool 進行擷取與操作" loading="eager" />
<figcaption>圖 1：Xvfb 的核心心智模型——GUI 用戶端透過 <code>DISPLAY=:99</code> 連線至完整的 X11 伺服器，所有像素寫入記憶體中的隱形緩衝區，再搭配外部工具進行截圖、錄影與合成輸入。</figcaption>
</figure>

## 2. 底層運作原理

當你以**顯示編號（Display Number）**如 `:99` 啟動 Xvfb 後，用戶端會透過環境變數 `DISPLAY=:99` 找到它。在底層，X.Org 會建立本地 **Unix Domain Socket**（本機行程間通訊 Socket，`/tmp/.X11-unix/X99`），並在 `/tmp/.X99-lock` 寫入鎖定檔以標記該編號已被佔用。若明確開啟 **TCP**（傳輸控制協定）監聽（`-listen tcp`），伺服器則會監聽 `6000 + display` 連接埠（`:99` 對應 `6099`）；現代 Linux 發行版與 `xvfb-run` 預設皆會停用 TCP（`-nolisten tcp`），只允許本機行程連線。

### 上游預設解析度與現代 TrueColor

上游 X.Org 的 `Xvfb(1)` **預設只建立 `0` 號螢幕，規格為 `1280x1024x8`**（寬 1280、高 1024、色深 **8-bit** 256 色）。這在 1994 年非常合理，但現代的 Chromium、Electron 與 Qt 都需要 **24-bit TrueColor** RGB 色彩模式。雖然部分發行版可能調整打包預設值或於文件建議改用 24-bit，實務上**一律建議明確加上 `-screen 0 1920x1080x24`**（或 `1280x720x24`），避免跨環境發生色階斷層或崩潰。

### 三種畫面緩衝區配置模式

根據 `Xvfb(1)` 說明，Xvfb 支援三種記憶體後端模式來保存虛擬畫面：

| 後端模式 | 啟動參數 | 記憶體配置方式 | 快照格式與說明 |
| :--- | :--- | :--- | :--- |
| **行程記憶體（預設）** | *（無）* | 透過 `malloc()` 在行程虛擬記憶體中配置 | 預設且速度最直接；生命週期隨 `Xvfb` 行程結束而釋放。 |
| **記憶體映射檔案** | `-fbdir <dir>` | 使用 **`mmap`/`msync`**（POSIX 檔案映射系統呼叫）建立 `<dir>/Xvfb_screen<n>` 檔案 | 格式為 **`xwd`**（X Window Dump）——直接複製檔案即可取得含游標的螢幕快照，並以 `xwud` 檢視。 |
| **System V 共享記憶體** | `-shmem` | 配置 SysV 共享記憶體區段，並印出各螢幕的 ID | 同樣為 **`xwd`** 格式，供其他行程直接讀取。 |

其他 Xvfb 專屬參數還包含 `-pixdepths <list>`（額外支援的 1–32 位元像素深度清單）、`-blackpixel` / `-whitepixel`，以及供伺服器開發者使用的 `-linebias`。

### 3D、OpenGL 與軟體渲染

沒有實體 GPU 時，X11 應用程式呼叫 **GLX**（X Window 的 OpenGL 擴充介面）或 WebGL，會自動退回由 [**Mesa `llvmpipe`**](https://docs.mesa3d.org/drivers/llvmpipe.html) 接手的 **CPU**（中央處理器）軟體渲染。它利用 LLVM **JIT**（即時編譯）在 CPU 執行緒上執行光柵化運算，能確保功能相容，但在面對重度 WebGL 或 CSS 3D 動畫時，CPU 使用率會明顯飆升。

<figure class="mfig-frame">
<img src="/images/xvfb-virtual-framebuffer/fig02-x11-display-pipeline.zh-hant.svg" alt="管線流程圖：展示 DISPLAY=:99 經由 /tmp/.X11-unix/X99 或選用的 TCP 6099 進入 Xvfb，並呈現 malloc()、-fbdir mmap/msync xwd 檔案與 -shmem 三種緩衝區模式及 Mesa llvmpipe CPU 軟體渲染路徑" loading="lazy" />
<figcaption>圖 2：Xvfb 內部顯示管線——本地 Unix Socket 與選用 TCP <code>6000 + n</code>、三種緩衝區後端（<code>malloc()</code>、<code>-fbdir</code>、<code>-shmem</code>），以及 GLX 退回 <code>llvmpipe</code> 的 CPU 渲染路徑。</figcaption>
</figure>

## 3. 實戰指令與常用工具

### 直接啟動 Xvfb

在需要長期運行虛擬桌面的容器或測試機裡，你可以直接啟動 Xvfb，明確指定 24-bit 色深並停用 TCP 監聽：

```bash
# 啟動 :99 虛擬顯示器，1920x1080 24-bit TrueColor，僅限本機 Socket
Xvfb :99 -screen 0 1920x1080x24 -nolisten tcp -dpi 96 -noreset &
export DISPLAY=:99
```

這裡搭配了幾個常見的 `Xserver(1)` 參數：`-nolisten tcp` 封鎖遠端 TCP 連線、`-dpi 96` 在沒有實體螢幕尺寸時設定 **DPI**（每吋點數）、`-noreset` 避免最後一個用戶端斷線時重置伺服器。**安全性提醒：**網路上的舊教學經常加上 `-ac` 來略過權限錯誤，但 `-ac` 會完全關閉主機存取控制，`Xserver(1)` 手冊特別警告「*Use with extreme caution*（務必極度謹慎）」。在共用主機上切勿使用 `-ac`，請改用 `xauth` Cookie 驗證。

### CI 首選封裝腳本：`xvfb-run`

執行單一指令或 CI 工作時，最推薦使用 `xvfb-run`。需注意 **`xvfb-run` 是源自 Debian/Ubuntu 打包體系的封裝腳本**（常見於 Debian、Ubuntu 與 Arch 的 `xvfb` 套件），並非上游 X.Org `xorg-server` 原始碼的一部分；若在極簡 Alpine 映像檔中找不到它，需另外安裝或改用直接啟動 `Xvfb`。`xvfb-run` 依賴 **`xauth`**，會自動處理完整生命週期：

1. 建立暫存 `Xauthority` 檔案，並寫入 **`MIT-MAGIC-COOKIE-1`** 驗證憑證（預設協定符號為 `.`）。
2. 在背景啟動 `Xvfb` 並記錄 **PID**（行程識別碼）。
3. 設定 `DISPLAY` 與 `XAUTHORITY` 環境變數後執行你的指令。
4. 保存回傳碼、關閉 `Xvfb`、清理暫存憑證檔，最後以原指令的結束狀態碼退出。

```bash
# 自動從 99 開始尋找空閒編號並執行程式
xvfb-run -a --server-args="-screen 0 1920x1080x24" python3 gui_test.py

# 在 Linux CI 環境以有頭模式執行 Playwright 測試
xvfb-run --auto-servernum -- npx playwright test --headed
```

兩個常見小細節：不要把 `:1` 寫進 `--server-args`（請改用 `-n 1`），以及若在 `-s` 中寫入 `-nolisten tcp`，會覆蓋 `-l` 的設定。

### 擷取、錄影與操控 `:99` 隱形螢幕

既然沒有實體螢幕，我們就透過標準 X11 工具來觀察與操作它：

```bash
# 1. 原生 X Window Dump 截圖（若啟用 -fbdir 可直接複製 Xvfb_screen0）
xwd -display :99 -root -out screen.xwd
xwud -in screen.xwd

# 2. 透過 FFmpeg x11grab 擷取 PNG 截圖或錄製 MP4 影片
ffmpeg -f x11grab -video_size 1920x1080 -i :99 -frames:v 1 screenshot.png
ffmpeg -f x11grab -video_size 1920x1080 -r 30 -i :99 session.mp4

# 3. 透過 XTEST 擴充功能送出合成鍵盤與滑鼠事件
DISPLAY=:99 xdotool mousemove 640 360 click 1 type "Hello Xvfb"

# 4. 在本機端掛載 VNC（Virtual Network Computing）檢視器進行即時除錯
x11vnc -display :99 -localhost
```

> **`x11vnc` 維護狀態提醒：** 上游 [`LibVNC/x11vnc`](https://github.com/LibVNC/x11vnc) 倉庫目前標示為**停止維護並徵求新維護者**。搭配 `-localhost` 或 SSH 通道做本機除錯仍很方便，但請勿直接暴露在不可信任的網路環境中。

### Playwright、Cypress 與 Docker `--shm-size`

[**Playwright**](https://playwright.dev/docs/ci) 與 [**Cypress**](https://docs.cypress.io/app/continuous-integration/overview) 在無頭 Linux 伺服器上跑有頭 Chromium 或 Electron 測試時，底層都仰賴 Xvfb。在 Docker 容器內要特別留意：預設的 `/dev/shm` **`tmpfs`**（記憶體暫存檔案系統）空間只有 **64 MB**，而 Chromium/Electron 會大量透過 **`MIT-SHM`**（X11 共享記憶體擴充）與 **IPC**（行程間通訊）傳遞畫面，一旦塞爆就會無預警出現 `SIGTRAP` 分頁崩潰。啟動容器時請加大共享記憶體：

```bash
docker run --rm --shm-size=2g my-ci-runner \
  xvfb-run -a --server-args="-screen 0 1920x1080x24" npx cypress run
```

若所在的容器平台無法調整 `--shm-size`，可為 Chromium 加上 `--disable-dev-shm-usage`，讓它改用 `/tmp`（代價是略微增加磁碟 I/O 開銷）。

## 4. Xvfb vs. Headless 瀏覽器 vs. Wayland

沒有螢幕的顯示方案不只一種。以下整理四種主要架構（以及 **VNC** 遠端畫面串流）的差異，方便依場景挑選：

| 方案 | 顯示協定 | 繪圖後端 | 需要實體螢幕？ | 最適合場景 |
| :--- | :--- | :--- | :--- | :--- |
| **實體 X11（`:0`）** | X11 | 實體 GPU 硬體加速 | 是 | 本機開發工作站、實體資訊看板。 |
| **Xvfb（`:99`）** | X11 | 記憶體緩衝區 + `llvmpipe` CPU | 否 | 傳統 X11 軟體（Qt/GTK/Swing）、Cypress/Electron、有頭 CI、AI Agent 虛擬桌面。 |
| **Chromium `--headless=new`** | 無（瀏覽器原生） | 瀏覽器內建渲染引擎 | 否 | 不需桌面視窗管理器的純網頁自動化，資源開銷更低。 |
| **Wayland Headless（`Weston` + `Xwayland`）** | **Wayland**（+ X11 相容層） | 無頭合成器後端（`Weston` 參考合成器） | 否 | 現代 Wayland 原生環境與更佳隔離性；舊 X11 程式仍需透過 `Xwayland`。 |

若需要讓人類即時觀看虛擬桌面，可以在虛擬顯示器上再疊加一層 **RFB**（Remote Framebuffer）協定串流——例如 `Xvfb` 搭配 `x11vnc`，或直接使用整合 VNC 的 `Xvnc`。

<figure class="mfig-frame">
<img src="/images/xvfb-virtual-framebuffer/fig03-headless-vs-xvfb.zh-hant.svg" alt="四欄靜態比較圖：對比實體 X11（:0 實體 GPU 與螢幕）、Xvfb（:99 記憶體緩衝區與 llvmpipe）、Chromium --headless=new（無 X 伺服器）與 Wayland Headless（Weston 無頭後端與 Xwayland 相容層）" loading="lazy" />
<figcaption>圖 3：實體 X11、Xvfb、Chromium <code>--headless=new</code> 與 Wayland Headless（Weston + <code>Xwayland</code>）在顯示架構、渲染方式與適用場景上的靜態對比。</figcaption>
</figure>

## 5. 常見踩坑與安全檢查清單

1. **殘留的 `/tmp/.X99-lock`：** 若 `Xvfb` 被 `SIGKILL` 強制終止，鎖定檔會留在系統上，導致下次啟動 `:99` 報錯 `Server is already active for display 99`。確認沒有相關行程後移除 `/tmp/.X99-lock`（與 `/tmp/.X11-unix/X99`），或改用 `xvfb-run -a`。
2. **8-bit 預設色深導致異常：** 漏寫 `-screen 0 1920x1080x24` 會落回上游的 `1280x1024x8`，造成色階斷裂、缺少透明通道，甚至讓現代 GUI 框架直接閃退。
3. **Docker 預設 64 MB `/dev/shm`：** 請務必設定 `--shm-size=2g`（或替 Chromium 加上 `--disable-dev-shm-usage`），避免隨機的 `SIGTRAP` 崩潰。
4. **並行 CI 的競態條件（Race Condition）：** 多個平行任務若寫死 `:99`，會互相搶奪鎖定檔與 Socket。改用 `xvfb-run -a` 可大幅緩解；在極高併發下，`xvfb-run -a` 仍偶爾可能出現「檢查後啟動」的短暫競態，最穩健的做法是替每個任務配置獨立容器或明確分配不重複的顯示編號。
5. **共用主機避免使用 `-ac`：** 停用存取控制後，任何本機（或在開啟 TCP 時的遠端）使用者都能監聽畫面與注入按鍵。請維持 `xauth` / `MIT-MAGIC-COOKIE-1` 驗證。
6. **保持 `-nolisten tcp` 開啟：** 除非在受保護的內網中有明確遠端連線需求，否則應將 Xvfb 限制於本機 Unix Domain Socket `/tmp/.X11-unix/X<n>`。

## 6. 名詞速查表

| 術語／縮寫 | 簡短說明 |
| :--- | :--- |
| **Xvfb** | X Virtual Framebuffer，將畫面繪製於虛擬記憶體而非實體硬體的 X11 顯示伺服器。 |
| **X11** | X Window System 第 11 版，Unix/Linux 經典且支援網路透明的視窗協定，由 X.Org 維護。 |
| **Framebuffer** | 畫面緩衝區，儲存螢幕像素色彩值的連續記憶體區域。 |
| **DISPLAY** | 環境變數（如 `:99`），指定 X11 用戶端應連線的 Unix Socket（`/tmp/.X11-unix/X99`）或 TCP 埠（`6000 + n`）。 |
| **MIT-SHM** | X11 共享記憶體擴充功能，加速用戶端與 X 伺服器之間的本機影像傳輸。 |
| **XTEST** | X11 擴充功能，供 `xdotool` 等工具注入合成的鍵盤與滑鼠事件。 |
| **GLX** | OpenGL Extension to the X Window System，負責在 X11 視窗上建立與銜接 OpenGL 渲染內容。 |
| **llvmpipe** | Mesa 提供的 LLVM CPU 軟體光柵化驅動，在無實體 GPU 時執行 GLX/OpenGL 運算。 |
| **xauth** | 管理 `Xauthority` 檔案中 X11 授權 Cookie 的命令列工具。 |
| **MIT-MAGIC-COOKIE-1** | 基於共用權杖（Token）的 X11 驗證協定，確保只有持有憑證的用戶端可以連線。 |
| **xwd** | X Window Dump，原生 X11 螢幕傾印格式（搭配 `xwud` 檢視），也是 `-fbdir` 與 `-shmem` 的原始格式。 |
| **RFB / VNC** | Remote Framebuffer 協定，支撐 `x11vnc`、`Xvnc` 等遠端虛擬桌面檢視工具。 |
| **Wayland / Xwayland** | 取代 X11 的現代 Linux 顯示協定，搭配 `Xwayland` 相容層讓舊有 X11 程式繼續運作。 |
| **CI/CD** | 持續整合與持續交付管線，常於無螢幕的建置伺服器上執行自動化測試。 |
| **`/dev/shm`** | Linux 的 tmpfs 共享記憶體掛載點（Docker 預設僅 64 MB），供高效 IPC 與 `MIT-SHM` 使用。 |

<p class="mfig-source-note"><strong>已驗證官方來源連結：</strong><a href="https://www.x.org/releases/current/doc/man/man1/Xvfb.1.xhtml" target="_blank" rel="noopener noreferrer">Xvfb(1) — virtual framebuffer X server for X Version 11</a> · <a href="https://www.x.org/releases/current/doc/man/man1/Xserver.1.xhtml" target="_blank" rel="noopener noreferrer">Xserver(1) — X Window System display server</a> · <a href="https://gitlab.freedesktop.org/xorg/xserver/-/tree/master/hw/vfb" target="_blank" rel="noopener noreferrer">X.Org X Server GitLab — hw/vfb/</a> · <a href="https://manpages.debian.org/bookworm/xvfb/xvfb-run.1.en.html" target="_blank" rel="noopener noreferrer">xvfb-run(1) — xvfb — Debian bookworm — Debian Manpages</a> · <a href="https://manpages.debian.org/bookworm/xvfb/Xvfb.1.en.html" target="_blank" rel="noopener noreferrer">Xvfb(1) — xvfb — Debian bookworm — Debian Manpages</a> · <a href="https://man.archlinux.org/man/Xvfb.1.en" target="_blank" rel="noopener noreferrer">Arch manual pages — Xvfb(1)</a> · <a href="https://man.archlinux.org/man/xvfb-run.1.en" target="_blank" rel="noopener noreferrer">Arch manual pages — xvfb-run(1)</a> · <a href="https://docs.mesa3d.org/drivers/llvmpipe.html" target="_blank" rel="noopener noreferrer">LLVMpipe — The Mesa 3D Graphics Library latest documentation</a> · <a href="https://developer.chrome.com/docs/chromium/new-headless" target="_blank" rel="noopener noreferrer">Chrome Headless mode | Automation and testing | Chrome for Developers</a> · <a href="https://playwright.dev/docs/ci" target="_blank" rel="noopener noreferrer">Playwright — Continuous Integration</a> · <a href="https://docs.cypress.io/app/continuous-integration/overview" target="_blank" rel="noopener noreferrer">Cypress — Continuous Integration Overview</a> · <a href="https://wayland.pages.freedesktop.org/weston/toc/running-weston.html" target="_blank" rel="noopener noreferrer">Running Weston — weston 16.0.93 documentation</a> · <a href="https://github.com/LibVNC/x11vnc" target="_blank" rel="noopener noreferrer">GitHub - LibVNC/x11vnc: a VNC server for real X displays</a> · <a href="https://docs.docker.com/engine/containers/run/#runtime-constraints-on-resources" target="_blank" rel="noopener noreferrer">Docker — Runtime constraints on resources</a> · <a href="https://www.x.org/wiki/Releases/History/" target="_blank" rel="noopener noreferrer">X.Org — Releases History</a></p>
