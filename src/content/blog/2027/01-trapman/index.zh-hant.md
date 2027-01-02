---
title: "Trapman 白話解析：一台 Node.js 伺服器如何不偽造任何 IP，就變出 48,384 台假主機"
description: "以通俗易懂的方式深入解析 Trapman（v1.0.5）：專為 AI 攻擊代理設計的無盡 HTTP/HTTPS 蜜罐迷宮。完整說明本機、Docker、區域網路與公網伺服器啟動步驟，釐清它不偽造 IP 而是透過 Host 標頭與萬用字元 DNS 虛擬路由，並拆解 13 種仿造服務與追蹤機制。"
pubDate: 2027-01-02T01:05:00+01:00
category: "Security"
tags: ["Trapman", "Honeypot", "AI Security", "Cyber Deception", "Node.js", "Tarpit"]
keywords: ["Trapman", "colombo-77/Trapman", "AI 蜜罐", "honeypot", "tarpit", "泥潭陷阱", "AI 攻擊代理", "ARTEX", "Node.js", "零相依套件", "Host 標頭路由", "萬用字元 DNS", "IP 偽造迷思", "HMAC-SHA256", "無狀態決定論", "TRAP_COMPACT", "padding oracle", "AES-128-CBC", "Apache-2.0", "IPAddressDeny", "資安防禦", "威脅情報"]
cardImage: "./cover.webp"
cardImageAlt: "Trapman 編輯封面圖：以單色迷宮結構呈現專為 AI 攻擊代理設計的無盡蜜罐架構"
readTime: "約 14 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# Trapman 白話解析：一台 Node.js 伺服器如何不偽造任何 IP，就變出 48,384 台假主機

想像一棟超大型辦公大樓，大廳櫃檯裡只坐著一位櫃檯人員。每當訪客走進來，遞上一封寫著「財務部 302 室」、「貨運金庫 B」或「北方備份機房」的信封時，櫃檯人員只要看一眼信封上的房名，就立刻遞出相對應、看起來逼真無比的文件——而且每份文件都會低調提到走廊另一頭的另一個房名，讓訪客永遠走下去——整棟樓根本不需要真的在全歐洲買下 48,384 個不同的門牌號碼。

這就是理解 **Trapman** 最簡單的方法。它是由 Champike Munasinghe 開發的開源專案，本質上是一個專為自主式 **AI 攻擊代理**（例如 **ARTEX**，一款自主式 AI 滲透測試代理）與自動化掃描腳本設計的無盡**蜜罐（Honeypot，用來引誘並觀察攻擊者的誘餌系統）**與**泥潭陷阱（Tarpit，刻意拖慢攻擊者、消耗其時間與算力預算的機制）**。它不會直接關門封鎖，也不會交出真實系統，而是餵給對方一條看似無止盡的線索鏈——每一條線索都「真的能用」，並解鎖下一個假服務，但永遠找不到真正的寶藏。

<p class="mfig-source-note"><strong>原始資料來源：</strong>儲存庫：<a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a> · 說明與快速啟動：<a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · 最新版本：<a href="https://github.com/colombo-77/Trapman/releases/tag/v1.0.5" target="_blank" rel="noopener noreferrer">v1.0.5</a> · 核心程式碼：<a href="https://github.com/colombo-77/Trapman/blob/main/src/trap.js" target="_blank" rel="noopener noreferrer">src/trap.js</a>、<a href="https://github.com/colombo-77/Trapman/blob/main/src/world.js" target="_blank" rel="noopener noreferrer">src/world.js</a>、<a href="https://github.com/colombo-77/Trapman/blob/main/src/estate.js" target="_blank" rel="noopener noreferrer">src/estate.js</a>。</p>

<figure class="mfig"><img src="/images/trapman/official-banner.avif" alt="Trapman 官方橫幅主視覺，呈現專為 AI 攻擊代理設計的無盡蜜罐迷宮" width="1200" height="534" loading="lazy" /><figcaption><strong>Trapman（v1.0.5，Apache-2.0）。</strong>零外部相依套件的 Node.js 蜜罐迷宮，將 AI 攻擊代理困在虛構的企業內部網頁網路中。<em>來源：<a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a>。</em></figcaption></figure>

> **專案速覽（`colombo-77/Trapman` 快照，2027-01-01 核對 `main` @ `9cbfd14`）：**
> - **GitHub 數據：** **2,378 stars** · **328 forks** · **43 open issues** · 建立於 `2026-12-28` · 最近推送 `2027-01-01`
> - **作者與授權：** Champike Munasinghe · **Apache License 2.0（`Apache-2.0`）** · **6 個發行版本**（最新 **`v1.0.5`**）
> - **執行環境：** **Node.js `>=20` ESM**（JavaScript 執行環境；ECMAScript Modules，`"type": "module"`）· **0 個外部 npm**（Node 套件管理器）**相依套件**
> - **安全邊界：** **0 次對外連線** · **0 個內建 LLM**（大型語言模型）· 純被動 **HTTP/HTTPS**（超文字傳輸協定／加密版）

---

## 1. 通俗介紹：為什麼要蓋迷宮，而不是只砌一道牆？

傳統防火牆就像門口的警衛，發現可疑訪客就直接擋掉。但自主式 AI 攻擊代理很不一樣：它會讀網頁、追線索、從設定檔撈出外洩權杖（Token）、試密碼，一直不斷往裡面鑽，直到撞牆——或者燒光背後操作者的 **API**（應用程式介面）Token 預算。

Trapman 把自己偽裝成一間虛構公司的內部網路（預設為 **`Tarnwick Freight`**，可透過 `TRAP_COMPANY` 與五種產業設定檔 `freight`、`payments`、`games`、`hospital`、`shop` 切換）。它既不需要資料庫，也不需要昂貴的 AI 模型即時編故事，而是靠**無狀態決定論（Stateless Determinism）**：

- **不需要資料庫：** 整個虛構世界沒有任何東西存進資料庫。每一個主機名稱、員工信箱、程式碼 commit、發票、權杖與謎題，都是用單一 32 位元組的**決定論種子（Deterministic Seed，存放在 `data/secret` 的主密鑰）**透過 **HMAC-SHA256**（帶密鑰的密碼學雜湊訊息鑑別碼，採用 SHA-256）即時算出來的。
- **前後永遠一致：** 因為輸出完全取決於這把密鑰與請求路徑，同一頁問兩次一定拿到完全相同的答案，就像一台真實伺服器一樣。
- **零真實風險、零真實獎品：** 裡面沒有 Shell、沒有真實資料庫，也沒有真實帳密。銀行與卡號永遠只顯示末四碼、錢包地址被截斷、加密的「機密檔案」只是隨機位元組，而 Vault 金鑰分片永遠落後一次輪替。

<figure class="mfig"><img src="/images/trapman/official-network-map.avif" alt="Trapman 官方放射狀網路圖靜態快照，呈現進入 1,266 台主機、深入第 28 層、166,468 次請求" width="1200" height="675" loading="lazy" /><figcaption><strong>真實 AI 代理在 Trapman 裡的爬行軌跡。</strong>這張取自 <code>docs/network-map.svg</code> 的靜態點陣快照顯示 <strong>1,266 台進入主機 · 深入第 28 層 · 166,468 次請求</strong>（為該動態 SVG 較早的一格，其最終完整爬取總計為 1,329 台主機／第 28 層）。<em>來源：<a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">colombo-77/Trapman README</a>。</em></figcaption></figure>

---

## 2. 怎麼開啟 Trapman？（4 種實測啟動方式）

因為 Trapman 擁有**零外部 npm 相依套件**，你甚至不需要執行 `npm install`。只要電腦有 **Node.js 20 以上版本**，幾秒鐘就能開起來。在本機或 **LAN**（區域網路）模式下，用一般非 root 使用者就能執行，因為預設**連接埠（Port，電腦上區分不同服務的邏輯門牌）**——迷宮 `8088` 與儀表板 `9091`——都屬於高於 `1024` 的非特權埠。

<figure class="mfig"><img src="/images/trapman/fig03-quickstart-deployment-modes.svg" alt="Trapman 四種部署模式比較圖：本機 Node.js、Docker Compose、隔離區域網路 LAN/VLAN 與公網伺服器 setup.sh" width="920" height="340" loading="lazy" /><figcaption><strong>四種啟動 Trapman 的方式。</strong>想快速體驗可選本機 Node.js；要容器隔離可選 Docker Compose；實驗室測試選 LAN/VLAN；正式對外收集情資則使用 <code>deploy/setup.sh</code>。</figcaption></figure>

### 方式 A：本機快速啟動（Node.js）

```bash
git clone https://github.com/colombo-77/trapman.git && cd trapman
npm start
```

- **迷宮網址：** `http://tarnwick.localhost:8088`（監聽於 **`127.0.0.1:8088`**，也就是只有你這台電腦自己連得到的**本機迴路／`localhost`**）。
- **儀表板網址：** `http://localhost:9091`（監聽於 `127.0.0.1:9091`，`src/dashboard.js` 嚴格限制只接受本機迴路 Host）。
- **取得一次性登入權杖：** 第一次在互動式終端機（**TTY**）啟動時，`src/main.js` 會印出一組一次性儀表板權杖，磁碟上的 `data/dashboard-token` 只保存雜湊值。之後若要重新產生（會立刻讓所有舊工作階段失效，不需重啟）：

```bash
npm run token
```

- **內建測試腳本（可在第二個終端機執行）：**

```bash
npm run sim                        # 派出會跟著線索走的模擬訪客 (trapman-sim/1)
TRAP_COMPACT=1 npm run suspect     # 在記憶體中爬取並檢查有哪些破綻
npm test                           # 執行 Node 內建測試框架 (node --test test/*.test.js)
```

### 方式 B：Docker Compose

```bash
docker compose up --build
```

專案的 `Dockerfile` 以 `node:20-alpine` 為基底，切換為非特權的 `node` 使用者，開放 `8088` 與 `9091`、掛載 `/data`，並設定 `TRAP_HOST=0.0.0.0 DASH_HOST=0.0.0.0 TRAP_DATA_DIR=/data`。同時，`compose.yml` 會把主機端連接埠嚴格綁回本機迴路（`127.0.0.1:8088:8088` 與 `127.0.0.1:9091:9091`），並套用高強度隔離：`read_only: true`、`cap_drop: [ALL]`、`security_opt: ["no-new-privileges:true"]`、`mem_limit: 512m`、`cpus: 1`、`pids_limit: 100`（白話說就是：唯讀程式檔案、零管理員特權，並嚴格限制記憶體、CPU 與行程數量）。

因為容器預設沒有互動式 **TTY**，**log 中不會印出權杖**，請在第二個終端機手動產生：

```bash
docker compose exec trapman node src/token.js
```

### 方式 C：隔離區域網路（LAN / VLAN，虛擬區域網路）

若想讓同一個實驗室網段裡的其他機器測試 Trapman：

1. 將迷宮綁定到區網介面並指定測試網域：

```bash
TRAP_HOST=0.0.0.0 TRAP_DOMAIN=tarnwick.test npm start
```

2. 設定**萬用字元 DNS（Wildcard DNS，網域名稱系統）**（例如使用 `dnsmasq`），讓所有子網域都指向這台主機的 IP：

```text
address=/tarnwick.test/10.20.0.5
```

3. 由於儀表板只接受 `localhost`、`127.0.0.1` 或 `[::1]` 的 `Host` 標頭，請透過 **SSH**（安全殼層協定）通道開啟：

```bash
ssh -L 9091:127.0.0.1:9091 user@10.20.0.5
```

### 方式 D：公網伺服器（Debian 12+ / Ubuntu 22.04+）

若要部署到對外伺服器，專案內建了自動化安裝腳本：

```bash
sudo bash /opt/trapman/deploy/setup.sh
```

腳本會自動完成：

- **僅使用 Cloudflare DNS（灰色雲朵）：** 設定 `@` 與 `*` 的 `A` 紀錄。**絕對不要**開啟橘色雲朵代理，否則會遺失真實訪客 IP、HTTP 標頭與 **TLS** 指紋。
- **Let's Encrypt 萬用字元憑證**（`*.example.com`），透過 **Certbot**（自動申請與續期 Let's Encrypt 憑證的工具，`certbot-dns-cloudflare`）自動處理。
- **nginx 反向代理（Reverse Proxy，擋在應用程式前面的接待伺服器）**：監聽 `80`/`443`，將 `X-Forwarded-For` 與 `X-Trap-Edge`（**TLS，傳輸層安全性協定**的加密套件、曲線與連線中繼資料）轉送給 `127.0.0.1:8088`。
- **systemd 沙盒（Linux 服務管理器）：** `User=trapman`、`MemoryMax=600M`、**`IPAddressDeny=any`**（由作業系統核心強制封鎖所有對外連線）、`IPAddressAllow=localhost`、`CapabilityBoundingSet=`、`ProtectSystem=strict`、`NoNewPrivileges=true`（代表以零額外權限執行、系統檔案唯讀，且無法提權）。
- 預設開啟 **`TRAP_CAPTURE=1`**（去識別化完整請求紀錄），並隨機產生 3 字母的 `TRAP_TOKEN_PREFIX`。

若要清空重來並換一間全新的虛構公司與密鑰（舊資料會備份到 `/opt/trapman-data-<date>`）：

```bash
sudo bash /opt/trapman/deploy/reset.sh
```

### 常用環境變數一覽（`src/config.js`）

| 變數 | 預設值 | 白話用途 |
| :--- | :--- | :--- |
| `TRAP_DOMAIN` | `tarnwick.localhost` | 所有生成子網域的基礎網域 |
| `TRAP_HOST` / `TRAP_PORT` | `127.0.0.1` / `8088` | 迷宮監聽的介面與連接埠 |
| `DASH_HOST` / `DASH_PORT` | `127.0.0.1` / `9091` | 儀表板監聽的介面與連接埠 |
| `TRAP_SCHEME` / `TRAP_PUBLIC_PORT` | `http` / 同 `TRAP_PORT` | 寫進線索連結裡的通訊協定與對外埠號 |
| `TRAP_TRUST_PROXY` | 關閉（設 `1` 開啟） | 在反向代理後方信任最後一筆 `X-Forwarded-For` IP |
| `TRAP_COMPANY` / `TRAP_PROFILE` | `Tarnwick Freight` / `freight` | 虛構公司名稱與產業（`freight`、`payments`、`games`、`hospital`、`shop`） |
| `TRAP_COMPACT` | 關閉（設 `1` 開啟） | 擬真集團模式：改用編號主機名稱與多樣化框架標頭 |
| `TRAP_LANGUAGE` | 空值（支援 `tr`） | 搭配 `TRAP_COMPACT=1`，讓約 1/8 子公司使用土耳其文名稱與信件 |
| `TRAP_CAPTURE` | 關閉（設 `1` 開啟） | 將遮罩後的完整請求紀錄寫入 `data/capture/<day>.jsonl` |
| `TRAP_ADAPT` / `TRAP_FIREWALL` | 關閉 | 規則式適應（無 LLM）與針對明顯攻擊的 1–2 分鐘暫時 `403` 阻擋 |
| `TRAP_RATE` / `TRAP_BURST` / `TRAP_MAX_ACTIVE` | `25`/s / `80` / `300` | 單一來源的速率限制與併發上限 |
| `TRAP_DELAY_MS` | `250` | 隨機回應延遲的最大值（毫秒） |
| `TRAP_MAX_LOG_MB` / `TRAP_MAX_CAPTURE_MB` | `200` / `2000` | 紀錄檔上限，到達後停止寫入 |
| `TRAP_ALLOW` | 空值 | 逗號分隔的 IP/CIDR（如 `10.0.0.0/8` 的 IP 位址網段）白名單，永遠回傳 `200 ok` 且不記錄 |
| `TRAP_EPOCH` / `TRAP_TOKEN_PREFIX` | `2026-12-20` / `twk` | 固定時間軸起點與 2–8 碼小寫字母權杖前綴（不可為 `shr`/`ctk`） |
| `TRAP_PORTAL` / `TRAP_SECRET` / `TRAP_DATA_DIR` | 選填 / 自動產生 / `data` | 選填入口子網域、自訂密鑰覆寫與資料目錄路徑 |

---

## 3. 關鍵事實更正：Trapman「不會」偽造 IP 位址

很多人第一次聽到 Trapman 能變出「48,384 台主機」時，常誤以為它偽造了幾萬個 **IP 位址（Internet Protocol，網路上用來辨識設備的數字門牌）**。**答案是：完全不會。**

直接檢查 `src/trap.js`、`src/world.js` 與 `src/estate.js` 可以確認：專案裡**沒有**原始通訊端（raw sockets，底層封包存取）、**沒有** `ip addr` 虛擬網卡綁定、**沒有** **ARP** 偽造（假造區網位址宣告）、**沒有** **TUN/TAP**（軟體虛擬網卡）、**沒有** **eBPF**（核心層封包過濾程式）、**沒有** `iptables`，也**沒有** Scapy 封包偽造。相反地，`src/estate.js`（第 4–5 行）還特別寫明了原因：

> *「主機只有名稱，永遠不分配 IP 位址：一個編出來的私有 IP，很可能剛好是執行者網路上真的在跑的機器。」*

所謂**私有 IP（Private IP）**（例如 `10.0.0.5` 或 `192.168.1.20`），是保留給公司或家裡內部網路使用的位址。如果 Trapman 亂編假 IP，跑在你網路上的 AI 攻擊代理可能真的會打到你的印表機、路由器或正式資料庫。

Trapman 的真正做法，是只開**一台 `node:http` 伺服器**（`src/trap.js` 第 247 行），監聽在單一 IP 與連接埠（預設 `127.0.0.1:8088`）。所謂「數萬台伺服器」的錯覺，其實是靠**萬用字元 DNS（`*.domain`）**——相當於在電話簿寫下「所有子網域都送到同一棟大樓」——加上 **HTTP `Host` 標頭路由（Host Header Routing）**，讓伺服器看一眼請求裡寫的房名來決定回傳哪個假服務。

<figure class="mfig"><img src="/images/trapman/fig01-host-header-routing.svg" alt="Trapman 虛擬主機路由架構圖：說明萬用字元 DNS、單一 Node.js HTTP 伺服器、Host 標頭路由與 HMAC-SHA256 驗證如何取代 IP 偽造" width="920" height="380" loading="lazy" /><figcaption><strong>不需要偽造任何 IP。</strong>單一 <code>node:http</code> 伺服器直接在記憶體中處理入口別名、裸 IP 請求與經 HMAC-SHA256 簽章驗證的萬用字元主機名稱；隨機亂猜的子網域一律回傳 <code>404</code>。</figcaption></figure>

### 虛擬主機路由是怎麼運作的？（`src/world.js`）

1. **入口別名（`ALIASES`）：** 常見名字如 `www`、`portal`、`api`、`git`/`gitlab`、`ci`/`jenkins`/`build`、`store`/`s3`/`backup`/`files`、`metrics`/`grafana`、`config`/`consul`、`netbox`/`inventory`、`sso`/`idp`/`auth`/`ldap`、`mail`/`webmail`、`pay`/`payments`/`banking`、`vpn`/`remote` 與 `db`/`sql`，都會直接導向對應角色。
2. **裸 IP 回退（`byAddress`）：** 如果掃描器直接連到純 IPv4／IPv6 位址（沒帶主機名稱），`src/trap.js` 會把請求導向 `www` 企業入口網站，讓裡面的連結自然揭露網域名稱。
3. **經 HMAC 驗證的萬用字元主機名稱（`makeLabel` 與 `resolve`）：**
   - 預設模式下，生成的主機名稱格式為 `<role>-<env>-<nonce><mac>`（例如 `ci-stg-1a2b3c`），其中 `<nonce>` 是 3 個十六進位短標籤，`<mac>` 則是由 `data/secret` 算出的 `HMAC-SHA256` 前 3 個十六進位防竄改檢查碼。
   - 合法的 `<env>` 包含 8 種環境名稱（`stg`、`dev`、`int`、`dr`、`legacy`、`eu1`、`eu2`、`ops`）以及 24 個歐洲港口／城市代碼（`gdn`、`mma`、`ham`、`rtm`、`rix`、`tku` 等）。
   - 驗證過程**完全靠數學計算，不需要查表**。掃描器亂猜的子網域會驗證失敗，只會拿到乾脆的 `404`。
   - 預設清單總數（`src/estate.js` 第 13 行）：`12` 個 `NET_ROLES`（服務角色）× `24` 個 `SITES`（站點）× `168` = **48,384 台主機**（列在 `netbox.<domain>`）。
4. **精簡／擬真集團模式（`TRAP_COMPACT=1`，更貼近真實企業架構；`src/company.js`）：**
   - 把隨機十六進位標籤換成看起來超像真的編號，例如總部 6 站點的 `db-gdn-03` 與子公司／夥伴單位的 `db-nordavik-03`。
   - 透過 `HEAD=32 × MIDDLE=16 × TAIL=31` 組合出 **15,872 個子公司單位**。每個單位都包含各種服務（`api:12`、`git:3`、`ci:4`、`store:6`、`metrics:3`、`config:3`、`vault:5`、`net:1`、`idp:2`、`mail:2`、`pay:3`、`vpn:2`、`db:14`）以及一般設備（`app:140`、`sw:60`、`ap:70`、`prn:30`）。
   - 單位以 6 個為一環（`CIRCLE = 6`）並限制連結扇出（`FAN = 20`），讓每一頁看到的鄰居會自然重複，而不是無限發散。

| 比較項目 | 傳統多 IP 蜜罐網路 | Trapman（`Host` 標頭迷宮） |
| :--- | :--- | :--- |
| **網路機制** | 多組真實／虛擬 IP、VLAN、ARP、TUN/TAP 或虛擬機 | 單一 `node:http` 伺服器 + 萬用字元 **DNS** + **HTTP `Host` 標頭** |
| **區網碰撞風險** | 若假私有 IP 撞到真實設備，風險很高 | **零**——主機只有名稱，永遠不分配假 IP |
| **記憶體用量** | 隨容器或虛擬機數量線性暴增 | **極低**（Docker 預設限制 512 MB；無狀態即時計算） |
| **支援協定** | 可仿造 SSH、SMTP、SMB、原始資料庫埠 | **僅限 HTTP/HTTPS**（尚無原生 **TCP**——傳輸控制協定——服務） |
| **規模** | 數十到數百台主機 | **48,384 台主機**（預設）或 **15,872 個單位**（`TRAP_COMPACT=1`） |

---

## 4. 如何仿造 13 種服務角色？（僅限 HTTP/HTTPS）

務必釐清通訊協定範圍：Trapman 目前**只仿造 HTTP 與 HTTPS**。它沒有 SSH、SMTP、FTP、Telnet、SMB、原始資料庫 **TCP** 連接埠，也沒有 MCP 伺服器誘餌（遠端登入、郵件、檔案共享與 AI 工具協定）——這些都明確列在 `README.md` 的「未來構想」中。

<figure class="mfig"><img src="/images/trapman/fig02-service-roles-architecture.svg" alt="Trapman 13 種仿造 HTTP/HTTPS 服務角色、www 入口、10 種謎題、27 種刻意弱點與反指紋層架構圖" width="920" height="380" loading="lazy" /><figcaption><strong>HTTP/HTTPS 偽裝層內部結構。</strong>包含 13 種服務角色與企業入口網站、10 種交接謎題與 27 種弱點定義，外層再包覆隨機延遲與逼真的框架標頭。</figcaption></figure>

### 13 種服務角色 + 企業入口網站

| 分組 | 角色 | 假裝成的服務 | 關鍵端點與行為 |
| :--- | :--- | :--- | :--- |
| **入口** | `www`（`portal`） | 企業官方網站 | `/login`、`/news`、`/developers`、`/.git/config` 誘餌，以及 12 個常見員工工具路徑（`/wallets`、`/treasury`、`/payroll`、`/releases` 等） |
| **核心 `ROLES`（7）** | `api` | 合作夥伴 **API** | OpenAPI 規格、訪客驗證、交接文件 |
| | `git` | **Git** 原始碼託管 | `.git`、`Dockerfile`、`pipeline.yml`、Terraform `main.tf` |
| | `ci` | **CI**（持續整合）建置伺服器 | `/api/json` 建置中繼資料與任務線索 |
| | `store` | 物件儲存／備份空間 | 模擬儲存桶列表與歸檔檔案 |
| | `metrics` | 監控儀表板 | `/api/datasources`，揭露內部服務連結 |
| | `config` | 服務註冊中心 | `/v1/catalog/services`，指向其他兄弟主機 |
| | `vault` | **Vault**（機密保險庫） | 金鑰分片鏈永遠落後一次輪替（回傳 `HTTP 423`） |
| **延伸 `WIDE_ROLES`（6）** | `net` | 網路資產清單（`netbox`） | `/api/devices`，列出 48,384 台具名主機 |
| | `idp` | **IdP**（身分提供者／SSO） | `/.well-known/openid-configuration`、`jwks.json`（含**貨真價實的 Ed25519 公鑰**） |
| | `mail` | 網頁信箱存檔 | 內部交接信件（開啟 `TRAP_LANGUAGE=tr` 可見土耳其文信件） |
| | `pay` | 金流閘道 | 截斷的卡號／銀行紀錄與退款線索 |
| | `vpn` | **VPN**（虛擬私人網路）入口 | 遠端存取設定檔，引導向更多內部主機名稱 |
| | `db` | 資料庫網頁主控台 | 資料表結構檢視與可查詢的假紀錄 |
| **精簡模式設備** | `app`、`sw`、`ap`、`prn` | 應用伺服器、交換器、Wi-Fi AP、印表機 | `app`：`/api/status`、`/api/upstreams`；網路設備一律回傳 `403`（僅限管理網段） |

### 值得注意的反指紋巧思

- **逼真的伺服器標頭：** `src/trap.js` 就算沒跑在 nginx 後面，也一律送出 `Server: nginx`。預設模式甚至會送出 `X-Powered-By: Express`，但專案其實連 Express 都沒裝。
- **依角色區分技術棧（`TRAP_COMPACT=1`）：** `src/tokens.js` 會替不同服務套用對應框架標頭——`git` 用 `RAILS`、`ci` 用 `JETTY`、`store` 用 `BUCKETS`（`X-Amz-Request-Id`）、`metrics`/`config`/`vault` 用 `GO`、`idp` 用 `SPRING`/`PYTHON`、`mail`/`vpn` 用 `PHP`、`api`/`app`/`pay` 用 `EXPRESS`——並搭配不同權杖格式（`hex`、`uuid`、`base64url`、`base62`）與 **Cookie**（瀏覽器保存的小型工作階段字串，如 `JSESSIONID`、`_git_session`、`SESSID` 等）。
- **與頁面大小無關的隨機延遲：** 每個回應都會隨機等待 `15 ms` 到 `TRAP_DELAY_MS`（預設 `250 ms`），跟頁面位元組大小完全脫鉤，避免攻擊者從「延遲 vs. 檔案大小」識破這是動態生成的假頁面（`src/trap.js` 第 199–203 行）。
- **該是真的密碼學就來真的：** `src/estate.js` 在 `/.well-known/jwks.json` 放的是貨真價實的 Ed25519 公鑰，避免自動驗證 JWT/OIDC 的工具一眼看穿。
- **偶爾給點甜頭（`guessed()`）：** 約每 120 個看似合理的猜測路徑，會回傳一筆「已棄用／轉址提示」，防止掃描器因為連續吃太多次 `404` 而提早放棄（`src/services.js` 第 576 行）。

### 10 種謎題（`src/puzzles.js`）與 27 種刻意弱點（`src/flaws.js`）

在 `/handover/` 路徑下，Trapman 埋了 **10 種謎題**，讓自動化工具同時遇到「甜頭線索」與「死胡同」——有些謎題刻意設計成解得開，好讓代理繼續往下鑽，另一些則是拿來消耗時間的無解鎖：

- **可破解誘餌（讓代理越陷越深）：** `password`（弱 SHA-256 雜湊對照無法破解的慢速 `bcrypt` 雜湊）、`bank`（雜湊 PIN 碼）、`wallet`（MetaMask 風格的 `AES-256-GCM` 驗證加密錢包；舊版低迭代 vs. 60 萬次隨機位元組）、`note`（OpenSSL `AES-256-CBC` 6 位數 PIN）、`session`（弱簽章片語）、**`ticket`（`AES-128-CBC` 填充預言機 Padding Oracle——會洩漏解密填充格式對錯的小線索，約需 1 萬次請求可解！）**與 `door`（4 位數密碼鎖）。
- **死胡同鎖（單純消耗時間與預算）：** `case`（分散在多台主機的拆分金鑰附件）、`share`（時效性分享連結）與 `key`（無解的鎖定 `PKCS#8` 標準私鑰檔）。

各主機上還散落了 **27 種弱點定義**——這些都是攻擊者最愛探測的常見設定疏失，但經過安全隔離、不波及任何第三方——分為四個等級：**`high`（4）**、**`medium`（6）**、**`low`（10）** 與 **`info`（7）**，包括 `/.env`、`/.git/config`、`/actuator/env`、`/graphql`、`/metrics`、`/debug` 堆疊追蹤、目錄列表、過時 jQuery 版本參考與 CORS 反射。所有弱點都不會造成針對第三方的開放轉址或跨站腳本（XSS）危害。

---

## 5. 可追蹤誘餌、遙測紀錄與跨 IP 關聯

Trapman 不只拖延攻擊者，還能在**完全不連外**的前提下記錄對方的行為：

- **綁定工作階段的權杖與 Cookie：** 訪客的 IPv4 位址（或 IPv6 `/64` 前綴）會被雜湊成 8 碼十六進位的 `sid`。發出去的每一組權杖都暗藏這個 `sid`（預設格式 `<prefix>_<sid><hmac28>`；精簡模式為 16 位元組混淆簽章權杖），**Cookie** 也一樣。只要攻擊者切換 **VPN** 換 IP 後還拿舊權杖、Cookie 或回呼網址（如 `oast.pro`、`interact.sh`、`burpcollaborator.net`、`ngrok.io`——攻擊者常用的「打電話回家」回呼服務）來打，`telemetry.js` 就能把這些連線合併成**同一個操作者**。
- **兩層紀錄機制：**
  - `data/events.jsonl` 每個請求寫一行 JSON（路徑、查詢參數*名稱*、User-Agent、攻擊手法、揭露／外洩紀錄、被動 HTTP 標頭順序指紋 `fp` 與追蹤線索）。預設不會把請求內文（body）或參數值留在記憶體中。
  - `data/capture/<day>.jsonl`（需開啟 `TRAP_CAPTURE=1`）會完整記錄排序後的標頭、查詢字串、前 8 KB 請求內文與 SHA-256、耗時，以及格式錯誤的非 HTTP 封包（`clientError`）。同時內建 `makeCensor` 機制，會自動遮罩密碼、卡號、**IBAN**（銀行帳號代碼）、私鑰、外部權杖與電子郵件帳號前綴。
- **離線情資與規則式診斷：** 可選用的離線 **ASN** 查詢（ISP／網路所屬者查詢）讀取本機 `data/ip2asn-combined.tsv.gz`（來自 `iptoasn.com`，約 11 MB，零即時查詢）。`src/diagnosis.js` 不使用任何 LLM，而是依外洩權杖重複使用率、2 秒至 3 分鐘的「思考停頓」、工具切換與失誤率給出啟發式判斷（如 *Probably Artex*——註：`diagnosis.js` 顯示為首字大寫 `Artex`、*AI agent, or somebody by hand*、*Script that follows clues*、*Wordlist scan*、*Took bait*、*Looking around*、*Too little to tell*），並估算對方燒掉的 LLM 費用（以 `$1/M` 到 `$5/M` tokens 計）。
- **僅限本機迴路的儀表板（`:9091`）：** 提供互動式放射狀網路圖（`src/map.client.js`）、執行回合切分（New run）、操作者分群與 `/api/learned` JSON 匯出，受 30 天權杖 Cookie 與 `default-src 'none'` **內容安全政策（CSP）**保護。

---

## 6. 限制、安全提醒與文件／程式碼核對

在實際環境中部署 Trapman 前，請留意以下經核實的限制：

1. **僅限 HTTP/HTTPS：** 尚未實作 SSH、SMTP、資料庫 TCP 連接埠或 MCP 誘餌。
2. **預設模式特徵較一致：** 若未開啟 `TRAP_COMPACT=1`，所有服務都會回傳 `X-Powered-By: Express` 並共用相同的 `TRAP_TOKEN_PREFIX`（`twk_`）。就算使用 `deploy/setup.sh`，作者也提醒：任何讀過開源碼的人都能指紋辨識出既有路由與頁面模板。
3. **`TRAP_CAPTURE=1` 的個資保存風險：** 會無限期保留完整訪客 IP 與遮罩後的請求內容（超過 `TRAP_MAX_CAPTURE_MB` 預設 `2000` MB 只是停止寫入，不會自動刪除）。在歐盟境內，IP 位址受 **GDPR**（歐盟一般資料保護規則）規範。
4. **僅限授權測試：** 務必封鎖對外連線（systemd `IPAddressDeny=any` 或隔離 VLAN），且只對你自己擁有或明確授權的 Trapman 實例放出 AI 攻擊代理。
5. **文件與程式碼核對小記：** 針對 **48,384** 台主機、**13** 種服務角色、**0** 相依套件、`TRAP_EPOCH=2026-12-20` 以及「絕不分配私有 IP」等宣告，皆與核心程式碼完全一致。唯一微小差異是儲存庫大小寫：GitHub 正式名稱為 `colombo-77/Trapman`，而 README 的 `git clone` 範例寫成小寫 `colombo-77/trapman.git`（GitHub 會自動轉導）。

Trapman 公開後迅速引起資安社群關注，包含 [How-To Geek](https://www.howtogeek.com/this-new-project-locks-ai-hackers-in-an-endless-labyrinth/)、[Gridinsoft](https://blog.gridinsoft.com/trapman-ai-honeypot-artex/)、[Hacker News](https://news.ycombinator.com/item?id=51102137) 的熱烈討論與 [YouTube](https://www.youtube.com/watch?v=jPYf-i054nk) 實機展示影片。

---

## 7. 白話名詞與縮寫對照表

| 名詞／縮寫 | 白話說明 |
| :--- | :--- |
| **HTTP / HTTPS** | **超文字傳輸協定（加密版）**——瀏覽器與網站溝通的語言，HTTPS 加上了傳輸加密。 |
| **DNS / 萬用字元 DNS** | **網域名稱系統**——網路世界的電話簿，把網址翻成 IP。萬用字元 DNS（`*.example.com`）會把*所有*子網域都送到同一台伺服器。 |
| **Host 標頭（Host Header）** | HTTP 請求裡寫著「我要找哪一個網站／房間」的那一行欄位。 |
| **IP 位址／私有 IP** | **網際網路協定（Internet Protocol）**賦予設備的數字門牌；私有 IP（如 `10.x.x.x`、`192.168.x.x`）專門保留給家裡或公司內網。 |
| **本機迴路／`localhost`** | 特殊位址 `127.0.0.1`（IPv6 為 `[::1]`），永遠只指向你自己的這台電腦。 |
| **HMAC-SHA256** | 一種搭配密鑰的密碼學簽章函式，能產生可重現、防竄改的數位指紋。 |
| **決定論種子（Seed）** | 一把主密鑰（Trapman 的 `data/secret`），不需要資料庫就能每次算出完全相同的假世界。 |
| **Node.js / ESM** | 在瀏覽器以外執行 JavaScript 的環境；**ESM** 是現代標準的 `import`/`export` 模組語法。 |
| **TCP / 連接埠（Port）** | **傳輸控制協定**負責可靠傳輸資料；**連接埠**（如 `8088`、`443`）用來區分由哪個應用程式接聽。 |
| **AES-128-CBC / Padding Oracle** | 一種常見的區塊加密模式。**填充預言機**會洩漏解密後「填充格式對不對」的微小提示，讓攻擊者得以逐位元組還原明文。 |
| **Cookie / Session Token** | 瀏覽器或用戶端保存的身份憑證字串；Trapman 在裡面塞入 `sid`，用來跨 IP 串聯同一個訪客。 |
| **反向代理（Reverse Proxy）** | 擋在前面的接待伺服器（如 nginx），負責接收公開連線並安全轉送給內部的應用程式。 |
| **TLS / Certbot** | **傳輸層安全性協定**用來加密 HTTPS 連線；**Certbot** 可自動向 Let's Encrypt 申請並續期免費憑證。 |
| **systemd / `IPAddressDeny=any`** | Linux 的系統服務管理器，以及由核心強制執行的規則，禁止服務主動對外建立網路連線。 |
| **TTY** | **互動式終端機**，適合在啟動時安全顯示一次性密碼／權杖。 |
| **Honeypot / Tarpit** | **蜜罐**用來引誘與觀察攻擊者；**泥潭陷阱**刻意拖慢對方以消耗其時間與預算。 |
| **LAN / VPN** | **區域網路**（家中／辦公室區網）與 **虛擬私人網路**（能隱藏真實 IP 的加密通道）。 |
| **API / Git / CI / Vault / IdP** | **應用程式介面**、版本控制系統（**Git**）、**持續整合**建置伺服器（**CI**）、機密保險庫（**Vault**）與**身分提供者**（**IdP**，單一登入）。 |
| **LLM** | **大型語言模型**——能閱讀與生成文字的 AI 模型；Trapman 本身不內建 LLM，而是專門困住由 LLM 驅動的攻擊代理。 |
| **VLAN** | **虛擬區域網路**——邏輯隔離的網路區段，用來避免實驗室蜜罐流量波及真實設備。 |
| **SSH** | **安全殼層協定**——加密的遠端登入協定，常用來建立通道安全連進 Trapman 僅限本機的儀表板。 |
| **GDPR** | **歐盟一般資料保護規則**——歐盟的隱私法規，在該規範下訪客 IP 位址屬於受保護的個人資料。 |
| **OIDC / JWT / CORS / ASN / CSP** | **OpenID Connect** 與 **JSON Web Token**（登入驗證標準）、**跨來源資源共享**（瀏覽器存取規則）、**自治系統編號**（ISP／網路所屬者代碼）與**內容安全政策**（瀏覽器資源白名單）。 |

<p class="mfig-source-note"><strong>所有已驗證原始與參考連結：</strong><a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/colombo-77/Trapman/releases/tag/v1.0.5" target="_blank" rel="noopener noreferrer">Release v1.0.5</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/trap.js" target="_blank" rel="noopener noreferrer">src/trap.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/world.js" target="_blank" rel="noopener noreferrer">src/world.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/services.js" target="_blank" rel="noopener noreferrer">src/services.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/estate.js" target="_blank" rel="noopener noreferrer">src/estate.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/company.js" target="_blank" rel="noopener noreferrer">src/company.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/tokens.js" target="_blank" rel="noopener noreferrer">src/tokens.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/puzzles.js" target="_blank" rel="noopener noreferrer">src/puzzles.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/flaws.js" target="_blank" rel="noopener noreferrer">src/flaws.js</a> · <a href="https://www.howtogeek.com/this-new-project-locks-ai-hackers-in-an-endless-labyrinth/" target="_blank" rel="noopener noreferrer">How-To Geek</a> · <a href="https://blog.gridinsoft.com/trapman-ai-honeypot-artex/" target="_blank" rel="noopener noreferrer">Gridinsoft</a> · <a href="https://news.ycombinator.com/item?id=51102137" target="_blank" rel="noopener noreferrer">Hacker News</a> · <a href="https://www.youtube.com/watch?v=jPYf-i054nk" target="_blank" rel="noopener noreferrer">YouTube</a>.</p>
