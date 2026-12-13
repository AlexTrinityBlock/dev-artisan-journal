---
title: "Wireshark 5.0.0 正式發布：行程感知封包擷取、JSONC 主題系統、階層式設定檔與 HTTP/3 全面重構"
description: "深入解析 2026 年 12 月 2 日發布的 Wireshark 5.0.0 重大更新：跨平台行程感知擷取（--process-info）、集中式 .jsonc 主題與 Theme Designer、階層式設定檔、內建 Lua 除錯器、4 MiB 可搜尋 zstd 壓縮、HTTP/3 完整重組與 35+ 新協定解析器，以及 Qt 6.12 與破壞性變更清單。"
pubDate: 2026-12-05T01:18:23+01:00
category: "Networking"
tags: ["Wireshark", "Wireshark 5.0", "Networking", "Packet Analysis", "HTTP3", "Open Source"]
keywords: ["Wireshark 5.0.0", "行程感知封包擷取", "pcapng 行程歸因", "HTTP/3 封包重組", "Zstd 可搜尋壓縮", "Wireshark Lua 除錯器", "JSONC 主題系統", "網路工程師", "資安維運監控", "封包分析實務"]
featured: false
author: "Alex Trinity"
readTime: "11 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Wireshark 5.0.0 封面圖：結合 Wireshark 官方標誌與行程感知擷取、zstd 壓縮及 HTTP/3 解析架構"
---

# Wireshark 5.0.0 正式發布：行程感知封包擷取、JSONC 主題系統、階層式設定檔與 HTTP/3 全面重構

**2026 年 12 月 2 日**，由非營利組織 Wireshark Foundation 維護的全球指標性網路協定分析工具正式推出 **[Wireshark 5.0.0](https://www.wireshark.org/news/20261202.html)**——這是繼 `4.6.x` 穩定分支與 `4.7.x`、`5.0.0rc1`、`5.0.0rc2` 開發週期之後，5.0 主線的首個穩定版本。這次大改版不僅帶來了長期備受期待的**跨平台行程感知封包擷取（Process-Aware Capturing）**、**集中式 `.jsonc` 主題引擎與內建 Theme Designer**、**階層式設定檔繼承**、**內建 Lua 除錯器**以及支援隨機搜尋的 **Zstandard（`zstd`）擷取壓縮**，更全面重構了 **HTTP/3** 解析器並新增超過 **35 種協定與檔案格式**。與此同時，Wireshark 5.0 也正式揮別 Qt 5 與舊版 Windows 平台，為現代化網路除錯與鑑識建立全新的技術基線。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文與發行文件</span> <a href="https://www.wireshark.org/news/20261202.html">Wireshark 5.0.0 Released</a> · <a href="https://www.wireshark.org/docs/relnotes/wireshark-5.0.0.html">Wireshark 5.0.0 Release Notes</a> · <a href="https://gitlab.com/wireshark/wireshark">Wireshark · GitLab</a></p>

<figure class="fig">
<img src="/images/wireshark-5-0/fig01-main-window.avif" alt="Wireshark 官方主視窗，展示封包清單、協定樹與封包位元組三欄式檢視介面" width="1066" height="792" loading="lazy" />
<figcaption>圖 1：Wireshark 主視窗維持經典的三欄式封包清單、協定樹與位元組檢視架構，並在 5.0.0 中全面導入集中式 JSONC 主題、全新 Delta 時間欄位與跨平台行程屬性欄位。（來源：<a href="https://www.wireshark.org/docs/wsug_html_chunked/ChUseMainWindowSection.html">Wireshark User’s Guide</a>）</figcaption>
</figure>

---

## 1. Wireshark 5.0 擷取到解析架構總覽

在深入各項新功能之前，先從系統資料流的角度觀察 Wireshark 5.0 的關鍵演進。從底層作業系統 Socket 表查詢、封包擷取寫入 `pcapng` 區塊，到上層的協定重組、統計分析與視覺化呈現，5.0.0 在管線的每一個階段都補上了關鍵拼圖：

<figure class="fig">
<img src="/images/wireshark-5-0/wireshark-5-0-pipeline.svg" alt="Wireshark 5.0 擷取到解析管線架構圖：從 OS Socket Tables 與 NIC 經 dumpcap --process-info 寫入 pcapng 與 zstd 4 MiB 壓縮區塊，再進入 HTTP/3、UET 等解析器與 Lua 除錯器，最後呈現於階層式設定檔、Distribution 統計與 JSONC 主題介面" width="960" height="400" loading="lazy" />
<figcaption>圖 2：Wireshark 5.0 從作業系統 Socket 查詢、行程中繼資料寫入、zstd 分塊壓縮到協定重組與分析介面的完整管線。</figcaption>
</figure>

---

## 2. 行程感知封包擷取與鑑識（`--process-info`）

過去在進行本機網路除錯或事件回應時，工程師最常遇到的痛點之一，就是看見異常連線卻無法直接從 `.pcapng` 檔案判斷「究竟是哪一個本機行程送出或接收了這個封包」。Wireshark 5.0.0 透過 `libwsutil` 新增的 `wsutil/process_lookup.h` 跨平台 API，正式為 **Windows、Linux 與 macOS** 提供原生的本機行程歸屬查詢能力。

### 擷取模式與細節等級

`dumpcap`、`tshark` 與 Wireshark 主程式現在支援 **`--process-info[=basic|full]`** 參數（圖形介面則位於 `Capture Options > Output` 分頁或 `capture.process_info` 偏好設定，GUI 預設即會記錄基本 PID 與行程名稱）：

| 模式 | 記錄欄位內容 | 適用場景 |
| :--- | :--- | :--- |
| **`basic`**（GUI 預設） | 行程識別碼（`PID`）、行程名稱（`Proc Name`）與啟動時間 | 日常開發與效能除錯，低額外負擔即可快速定位來源程式 |
| **`full`** | 除基本資訊外，額外記錄執行檔路徑、完整命令列參數（`cmdline`）、父行程 PID（`PPID`）、使用者 ID／名稱與執行檔 UUID | 資安鑑識、惡意程式分析與多租戶伺服器事件調查 |

### `pcapng` 儲存格式與隱私淨化

- **標準化與擴充區塊儲存**：行程資訊會寫入 `pcapng` 的 `epb_processid_threadid` 封包選項，以及 Wireshark 自訂行程資訊區塊（PEN `32622`，區塊項目類型 `3`），並同時相容 Apple Darwin 行程資訊區塊；即使後續重新存檔或轉寫，這些中繼資料也會完整保留。
- **解析欄位與內建設定檔**：協定樹中的「Process information」區段會暴露 `frame.process.*` 系列過濾欄位，並自動填入「User name」欄位；同時內建全新的 **「Processes」** 組態設定檔，直接加上 `PID` 與 `Proc Name` 兩欄方便檢視。
- **外分享前的隱私清除**：若需將擷取檔交付外部團隊或公開分享，可使用 **`editcap --discard-process-info`** 一鍵剝除檔案中的所有本機行程中繼資料，避免洩漏主機路徑、命令列密鑰或使用者資訊。

---

## 3. 集中式 `.jsonc` 主題系統與 Theme Designer

Wireshark 5.0.0 徹底重構了介面色彩管理機制，移除過去零散的個別顏色偏好設定，改由集中式的 **`.jsonc` 主題檔案**統一驅動整個 GUI（包含統計圖表與協定配色）。

### 內建主題與無障礙設計

在 `Appearance > Theme` 偏好設定頁面中，使用者可以選擇 **Light、Dark 或 System** 外觀模式，並獨立調整對比度（**System、Standard、High**）。5.0.0 隨附多套現代化與無障礙主題：

- 經典與高對比：`Wireshark Default`、`High Contrast`
- 色覺無障礙專用：`Protanopia & Deuteranopia`（紅綠色盲友善）、`Tritanopia`（藍黃色盲友善）
- 開發者熱門配色：`Solarized`、`Catppuccin Frappé`、`Catppuccin Macchiato`、`Catppuccin Mocha`、`Tokyo Night`、`Tokyo Night Storm`

此外，專家資訊（Expert Information）的嚴重等級圖示現在**同時透過形狀與顏色區分**，確保單色或色覺障礙環境下依然一目了然。既有 `Default` 設定檔中的選取、標記、忽略與 Follow Stream 自訂顏色，也會在首次升級時自動遷移為 **`Personal (Migrated)`** 主題。

### 互動式主題設計器與著色規則更新

透過 **`View > Internals > Theme Designer…`**，使用者可以在 Wireshark 內直接複製或建立個人 `.jsonc` 主題、調整介面與圖表調色盤、檢視唯讀衍生色彩，並即時對比基準主題的 JSONC 差異（Live Diff），同時在模擬的歡迎頁面與封包清單上預覽實際效果，亦可進行 `.jsonc` 主題的匯入與驗證匯出。

著色規則（Coloring Rules）也同步升級為 **`coloring_rules.jsonc`** 格式（僅在沒有個人 `coloring_rules.jsonc` 時才會轉換舊版 `colorfilters`）。若啟用 `gui.coloring_rules_include_disabled`，已停用的著色規則還能在協定樹中以淡化斜體顯示（對應 `frame.coloring_rule.*` 欄位），大幅簡化規則除錯流程。

<figure class="fig">
<img src="/images/wireshark-5-0/fig02-theme-designer.avif" alt="Wireshark 5.0 內建 Theme Designer 視窗，左側為 Catppuccin、Tokyo Night 等主題與調色盤編輯，右側提供歡迎頁面即時預覽" width="1200" height="703" loading="lazy" />
<figcaption>圖 3：Wireshark 5.0.0 全新內建的 Theme Designer（<code>View &gt; Internals &gt; Theme Designer</code>），支援多款現代化主題、色盲友善調色盤與即時預覽。（來源：<a href="https://www.wireshark.org/docs/wsug_html_chunked/ChCustThemesSection.html">Wireshark User’s Guide</a>）</figcaption>
</figure>

---

## 4. 階層式組態設定檔（Hierarchical Configuration Profiles）

在管理多個專案或排障情境時，過去建立獨立設定檔往往意味著必須重複複製大量的過濾器按鈕、著色規則與名稱解析清單。Wireshark 5.0.0 引入了**巢狀階層式設定檔**：

- **母子設定檔繼承**：組態設定檔現在可以建立在其他設定檔之下。子設定檔只要勾選 **「Include parent」**，即可直接繼承父設定檔（以及同名全域設定檔）的著色規則、標籤規則（Tagging rules）、Decode As 項目、已儲存過濾器、過濾巨集、過濾器按鈕、I/O Graphs 與 Plots。繼承而來的項目會顯示鎖頭圖示，並支援一鍵複製為本機可編輯副本。
- **名稱解析鏈結**：`hosts`、`subnets`、`ethers`、`services` 等名稱解析檔案，會從目前設定檔一路向上讀取至 `Default` 設定檔（以最近層級覆寫優先），並透過預設開啟的 `Include name resolution entries from parent profiles` 選項控制。

<figure class="fig">
<img src="/images/wireshark-5-0/fig04-config-profiles.avif" alt="Wireshark 組態設定檔管理員視窗，展示設定檔清單與階層式設定檔繼承管理" width="970" height="664" loading="lazy" />
<figcaption>圖 4：Wireshark 組態設定檔管理介面；在 5.0.0 中支援巢狀階層結構，讓子設定檔透過「Include parent」安全繼承父層規則與名稱解析。（來源：<a href="https://www.wireshark.org/docs/wsug_html_chunked/ChCustConfigProfilesSection.html">Wireshark User’s Guide</a>）</figcaption>
</figure>

---

## 5. 內建 Lua 除錯器與 4 MiB 可搜尋 `zstd` 擷取壓縮

### 內建 Lua 腳本除錯器

對於撰寫自訂協定解析器（Dissector）或 Post-dissector 的開發者而言，過去除錯 Lua 腳本往往只能依賴 `print` 輸出日誌。Wireshark 5.0.0 直接在 **`Tools > Lua Debugger`** 內建完整的圖形化除錯器，支援**中斷點（Breakpoints）**、**單步執行（Single-stepping）**、**變數檢視**、**運算式求值**以及**呼叫堆疊追蹤（Stack traces）**，大幅縮短自訂解析器的開發週期。

### Zstandard（`zstd`）可隨機搜尋壓縮

`Save Capture File As`、`Export Specified Packets` 對話框與 CLI 工具（`--compress zstd`）全面支援 **Zstandard 壓縮**。不同於傳統整檔串流壓縮在重新開啟大檔時必須從頭解壓，Wireshark 5.0 採用**獨立壓縮框架（每個框架最多包含 4 MiB 未壓縮資料）**，實現高速隨機搜尋（Random seeking）。使用者可透過 `capture.zstd_compression_level` 調整壓縮等級；搭配 Zstandard 1.4.0 以上版本時，設定負數等級還能啟用極速壓縮模式。

---

## 6. HTTP/3 解析器全面重構與 35+ 新協定支援

隨著 QUIC 與 HTTP/3 成為現代 Web 與即時串流的主力，Wireshark 5.0.0 對 **HTTP/3 解析器**進行了徹底翻新：

- **串流重組與解壓縮**：實作完整的 HTTP/3 資料重組，並支援 `gzip`、`deflate`、`brotli` 與 `zstd` 回應內容解壓縮。
- **媒體類型派送與互動追蹤**：根據 `Content-Type` 自動呼叫對應的媒體類型解析器，並補齊與 HTTP/1.1、HTTP/2 看齊的 **Follow Stream**、**Export Objects** 以及**請求／回應配對追蹤**。

### 新檔案格式與重點協定解析器（精選自 35+ 新增項目）

- **新檔案格式**：Bachmann M-Module、Xiph.org Ogg Stream。
- **高速網路與雲端原生**：Ultra Ethernet Transport（**UET**）、Generic UDP Encapsulation（**GUE**）、Linux Open vSwitch Netlink（**OVS**）、Linux `mac80211_hwsim` Netlink、**NATS**、**MySQL X Protocol（MySQLX）**、Perforce `P4RPC`。
- **即時媒體與物聯網／工控**：Media over QUIC Lite（**`moq-lite`**）、RTP over QUIC（**`RoQ`**）、SMPTE `ST2110-40`、OPC UA PubSub UADP（含 `UANodeSet` XML 自訂資料型別解碼）、`CoAP-EAP`、`DECT NR+`、`NMEA 2000`、ZigBee ZCL Generic Tunnel、`MCTP` over SMBus/I2C。
- **裝置診斷與遠端桌面**：Apple Darwin Metadata、Qualcomm Diagnostic（`QCDIAG`）、`RDP CONCTRL` 與 `RDPECAM`、Mikrotik RoMON、Real-Time Tracking Protocol（`RTTrP`）、`UDX`。
- **過濾器別名更新**：針對 IKEv1/IKEv2 協定，現在優先推薦使用 **`"ike"`** 作為顯示過濾器名稱（原本的 `"isakmp"` 仍保留為別名）。

---

## 7. 互動式探索器：Wireshark 5.0 CLI 建構器與主題／設定檔模擬

下方互動式工具可讓你即時切換 `--process-info` 模式、`--compress zstd` 等級、`--json-compact` 與 `tshark -z distribution` 欄位，觀察對應的 `pcapng` 行程樹輸出；亦可切換至第二個分頁，模擬階層式設定檔繼承鎖定規則與 `.jsonc` 主題色彩映射：

<div id="ws50-demo" data-lang="zh-hant"></div>
<script defer src="/js/wireshark-5-0-demo.js"></script>

---

## 8. 進階統計分析、CLI 生產力與介面人體工學升級

Wireshark 5.0.0 在日常分析效率上也帶來了大量高實用度的改進：

### 全新 `Distribution` 統計與夏農熵（Shannon Entropy）

透過 **`Statistics > Distribution`** 或 **`tshark -z distribution,<fields>`**，分析人員可以同時針對最多四個以逗號分隔的欄位計算出現頻率（支援顯示過濾器範圍限定與即時擷取動態更新），並以長條圖搭配**正規化夏農熵（Normalized Shannon entropy）**量化資料分布的集中或離散程度。在圖表項目上按右鍵還可直接執行 `Copy as Filter` 或 `Show in I/O Graph`。

<figure class="fig">
<img src="/images/wireshark-5-0/fig03-distribution-stats.avif" alt="Wireshark 5.0 Distribution Statistics 對話框，統計 ip.src 與 ip.ttl 欄位頻率並顯示長條圖與正規化夏農熵" width="608" height="412" loading="lazy" />
<figcaption>圖 5：全新 <code>Statistics &gt; Distribution</code> 統計視窗，可對多欄位進行頻率統計、長條圖視覺化與夏農熵運算。（來源：<a href="https://www.wireshark.org/docs/wsug_html_chunked/ChStatDistribution.html">Wireshark User’s Guide</a>）</figcaption>
</figure>

### 更多統計、標籤、介面與 CLI 亮點

- **行動網路與串流統計**：新增 **`Telephony > IMSI List`**（`tshark -z imsi`）列出行動網路擷取中的唯一 IMSI、封包數與起訖 Frame；`Statistics > Conversations` / `Endpoints` 亦新增 **`UDX`** 串流表格（`tshark -z conv,udx` / `endpoints,udx`）。
- **I/O Graphs 指數移動平均（EWMA）**：除了既有的簡單移動平均（SMA）外，新增 **EWMA** 平滑曲線選項。
- **封包標籤（Packet Tagging）**：支援使用 Emoji、自訂文字或 URL 為封包加上標籤，操作邏輯與著色規則類似。
- **UTF-8 檢視與匯出**：Packet Bytes 窗格能乾淨渲染多位元組 UTF-8 字元；`Export Packet Dissections CSV` 預設採用 UTF-8（可選加 BOM）。
- **精簡 JSON 與 SCTP 分割**：`tshark --json-compact` 會移除 `-T json` 與 `-T jsonraw` 的縮排空白以縮小體積並加速解析；`editcap --sctp-split` 可將包含多個 bundled DATA chunk 的 SCTP 封包拆分為獨立封包，並附上原始 Frame 註解。
- **全域縮放與新版歡迎畫面**：`View > Zoom In/Out` 現在會等比例縮放包含過濾列在內的整個視窗介面（簡報與教學錄影極為實用）；歡迎畫面重新設計為並排的 Open／Capture 選項，介面活動迷你折線圖（Sparklines）可跨工作階段保留、標示掉包線與擷取中斷區間，並持久化隱藏介面清單。
- **顯示過濾器與預設欄位優化**：英文邏輯運算子（`and`、`or`）不再區分大小寫，字串字面值也容許貼上文書軟體常見的彎引號（Smart/Curly quotes）；預設設定檔新增 **`Delta`** 欄位（顯示與前一個已顯示封包的時間差）；初步加入 **nDPI TCP Fingerprints** 支援。
- **`etwdump`（Windows ETW）擴充**：新增未加密 LDAP、SMB 用戶端／伺服器、WinInet／WinHTTP HTTPS 以及原始 HCI 事件的擷取提供者。

---

## 9. 破壞性變更、移除項目與平台需求

升級至 Wireshark 5.0.0 前，開發者、自動化管線與系統管理員務必確認以下相容性與平台要求變更：

- **正式放棄 Qt 5**：不再支援以 Qt 5 編譯 Wireshark；Windows 與 macOS 官方安裝包改為隨附 **Qt 6.12.1**（自 6.9.3 升級）。
- **Windows 最低版本與安裝包變更**：最低需求提升至 **Windows 10 21H2（build 19044）** 或 **Windows Server 2022**，隨附 **Npcap 1.89**（自 1.83 升級）。改用 WiX 7.0 建置的 MSI 安裝包不再內嵌 Visual C++ Redistributable，部署時需另行預裝。
- **macOS 簽章與 Linux 更新檢查**：macOS 映像檔與應用程式改用 Apple Developer ID Certification Authority（**G2**）簽署；Linux 版本新增選用的 PackageKit-over-D-Bus 發行版套件更新檢查（絕不會連線至 `wireshark.org`，且會自動略過自行編譯、Flatpak、Snap 與 AppImage 環境）。
- **移除 `dumpcap` 的 `TCP@host:port`**：遠端串流擷取請改用 `socat`、`ncat` 或 `netcat` 搭配 FIFO／具名管線（同時也能透過 TLS 加密傳輸）。
- **`sharkd` 安全性強化**：Windows 10 1803+ / Server 2019+ 開始支援 Unix domain sockets；TCP socket 綁定限制僅能用於本機 loopback IPv4/IPv6（且已被標記為棄用）；Linux 抽象網域 socket 會拒絕不同有效 UID 的連線端。
- **個別顏色偏好與 Heimdal Kerberos**：個別介面顏色偏好設定已全數移除，由 `.jsonc` 主題取代；連結 Heimdal Kerberos 已被標記為棄用（持續支援 MIT Kerberos）。
- **C 語言解析器與 `extcap` API 破壞性變更**：
  - `tvb_new_subset` 與 `tvb_length_remaining` 改採無號偏移量與長度（移除負數偏移量與 `-1` 長度用法，請改用 `tvb_new_subset_remaining`）。
  - `libwiretap` 將 Darwin PIB 抽象化為通用的 `WTAP_BLOCK_PROCESS_INFORMATION`。
  - UN\*X 系統上的 `extcap` 執行檔改為搜尋 `libexec` 路徑（例如 `/usr/libexec/wireshark/extcap`，可透過 `WIRESHARK_EXTCAP_DIR` 覆寫），並支援透過控制管線（`{control=N}` 位元欄位）傳送 `"Q"` 進行優雅結束。

---

## 結語

Wireshark 5.0.0 是一次兼顧深度與廣度的大版本躍進：行程感知擷取讓本機連線與程式歸屬不再需要人工交叉比對 `lsof` 或 `netstat`；`zstd` 4 MiB 獨立框架壓縮與階層式設定檔大幅提升了大型封包檔與多團隊協作的流暢度；而 HTTP/3 重構、Lua 除錯器與集中式 `.jsonc` 主題系統，則讓這款經典工具在 2026 年底依然穩居網路分析與資安鑑識的核心地位。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與官方文件</span> <a href="https://www.wireshark.org/news/20261202.html">Wireshark 5.0.0 Released</a> · <a href="https://www.wireshark.org/docs/relnotes/wireshark-5.0.0.html">Wireshark 5.0.0 Release Notes</a> · <a href="https://www.wireshark.org/download.html">Wireshark · Download</a> · <a href="https://gitlab.com/wireshark/wireshark">Wireshark · GitLab</a> · <a href="https://www.wireshark.org/docs/wsug_html_chunked/">Wireshark User’s Guide</a></p>
