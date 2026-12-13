---
title: "Docker Compose 內的隱密小徑：自訂 HTTP MCP Client Agent 應用的安全啟示"
description: "當開源 Docker Compose 架構的 Coding Agent 允許使用者自訂 HTTP MCP Server 時，為何會形成直通容器內網服務與宿主機內網的三跳式 SSRF 攻擊路徑？深入拆解雙網路隔離（internal: true）、IP 釘選出口代理與零信任內部驗證防禦架構。"
pubDate: 2026-12-06T23:20:26+01:00
category: "Security"
tags: ["Docker Compose", "MCP", "SSRF", "AI Agents", "Network Security", "Zero Trust", "Containers"]
keywords: ["Docker Compose 安全", "Model Context Protocol (MCP)", "SSRF 橫向移動", "雙網路隔離", "零信任容器架構", "AI 安全", "DevSecOps", "Agentic AI", "資安架構師", "雲原生安全"]
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "呈現 Docker Compose 內隱密小徑：自訂 HTTP MCP Client、SSRF 與內部橫向移動的編輯封面"
---

開源的 Coding Agent 與 AI 工作流專案，正快速把 `docker compose up` 當成標準的一鍵部署方式。為了讓使用者能外掛自己的知識庫、CI 狀態查詢或程式碼檢索工具，越來越多 Agent 平台都在設定介面中開放「**自訂遠端 HTTP MCP Server**」（支援 Model Context Protocol 的 `Streamable HTTP` 或 `HTTP+SSE` 傳輸）。表面上，這只是一個貼心的整合欄位；但在 Docker Compose 的預設網路模型下，這個設計等同於在整個容器叢集與宿主機內網之間，開闢了一條未受管制的隱密小徑。

<p class="mfig-source-note">核心技術參考：<a href="https://modelcontextprotocol.io/specification/2025-03-26/basic/transports" target="_blank" rel="noopener noreferrer">Model Context Protocol — Transports Specification</a>、<a href="https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Server-Side Request Forgery Prevention Cheat Sheet</a>，以及 <a href="https://docs.docker.com/compose/how-tos/networking/" target="_blank" rel="noopener noreferrer">Networking in Compose — Docker Docs</a>。</p>

## 架構陷阱：為什麼自訂 HTTP MCP Client 等同於可控 SSRF 原語？

在早期的本機 MCP 實作中，Agent 透過 `stdio` 啟動子行程與工具互動，通訊邊界僅限於同一台本機環境。然而當 Agent 被部署為多租戶或團隊共用的 Web 服務時，遠端傳輸成為必要條件——MCP 規格定義了基於 HTTP `POST` 與 Server-Sent Events（SSE）的 `Streamable HTTP`（以及早期的 `HTTP+SSE`）傳輸機制，讓 Agent 容器作為 **HTTP MCP Client**，主動向使用者提供的 URL 發起連線、送出 JSON-RPC 請求並讀取回應串流。

問題在於：**這個 HTTP 請求的目標位址、標頭或間接觸發時機，往往直接受控於使用者的 MCP 設定，甚至可能被惡意檔案或網頁中的 Prompt Injection 誘導。** 如果 Agent 容器本身沒有嚴格的出站（Egress）控制，允許使用者指定任意 HTTP MCP Server URL，本質上就是將一個**具備完整內網路由權限的 SSRF（Server-Side Request Forgery）代理原語**交到外部使用者手中。

在典型的開源 Docker Compose 專案中，開發者常有一個危險的誤解：「*我的資料庫、向量庫和模型推論服務都沒有在 `docker-compose.yml` 寫 `ports:` 對外映射，外部網路根本連不到，所以不用加驗證也沒關係。*」事實上，只要這套系統裡存在一個可以發起任意 HTTP 請求的 MCP Client，這道心理防線就會瞬間瓦解。

<figure class="mfig-frame">
<img src="/images/docker-compose-mcp-ssrf/fig01-attack-path.svg" alt="三跳式 SSRF 攻擊路徑圖：從不受信任的 MCP URL 或惡意重導向出發，經由預設 Docker Compose bridge 網路橫向存取內部未設防容器服務，並透過 NAT 偽裝觸及宿主機內網與雲端中繼資料端點" width="1120" height="460" loading="eager" />
<figcaption>FIG 01 // 三跳式 SSRF 攻擊路徑：當預設共享的 Docker Compose bridge 網路遇上未受限的自訂 HTTP MCP Client，攻擊流量可同時橫向滲透容器內網服務與縱向穿透宿主機內網。</figcaption>
</figure>

## 三跳攻擊路徑拆解

我們可以將這條從使用者輸入一路穿透到宿主機內網的攻擊鏈，精準拆解為三個跳點（Hops）：

### 第一跳：不受信任的輸入與 MCP Client 請求觸發

攻擊者（或遭受間接 Prompt Injection 劫持的 Agent 工作階段）在專案設定中填入自訂 HTTP MCP Server URL，或者指向一個受攻擊者控制的外部端點。在 MCP 握手階段（例如 `initialize` 請求或 SSE 連線建立）期間，Agent 容器內的 HTTP Client 便會依照設定發起連線。

即便平台在儲存設定時做過初步檢查，攻擊者仍能透過兩種常見手法讓第一跳在執行期轉向：

1. **HTTP `302` / `307` 重導向**：外部惡意 MCP Server 在收到 `POST /mcp` 或 `GET /sse` 時回傳 `302 Found`，將 `Location` 指向內部目標。多數 HTTP Client 函式庫（如 `httpx`、`axios`、`fetch`）預設支援或部分支援自動跟隨重導向。
2. **DNS Rebinding（DNS 重新綁定）**：攻擊者註冊一個 TTL 設為 `0` 秒的網域，第一次查詢（驗證時）回傳合法的公網 IP；幾毫秒後真正建立 TCP 連線時，權威 DNS 回傳 `127.0.0.1`、`169.254.169.254` 或內網私有 IP。

### 第二跳：打破「沒開 `ports:` 就安全」的容器內網橫向移動

Docker Compose 在未特別指定 `networks` 的情況下，會為整份 `docker-compose.yml` 自動建立一個名為 `<project>_default` 的共享 **`bridge` 網路**（通常配發在 `172.16.0.0/12` 區段，例如 `172.18.0.0/16`），並透過內建 DNS（`127.0.0.11`）讓所有服務彼此以服務名稱直接解析互通。

這意味著「沒有寫 `ports:`」只防住了來自宿主機外部網路的直接連線，**對於同一個 `bridge` 上的 Agent 容器來說，所有伴生服務都處於完全裸奔的狀態**：

- **`http://chromadb:8000` / `http://qdrant:6333`**：未啟用 Token 驗證的向量資料庫，可直接透過 REST API 讀取團隊私有知識庫 Embedding 與原始文件切片，甚至竄改或刪除集合。
- **`http://ollama:11434`**：本地 LLM 推論端點，可被強制拉取惡意模型、耗盡 GPU 資源，或列舉系統上正在執行的模型清單。
- **`http://admin-ui:8080` / 內部管理 API**：許多開源專案假設內部儀表板只透過 Reverse Proxy 暴露給管理員，卻未對容器間直連的請求做獨立驗證。
- **非 HTTP 協定探測（如 `redis:6379`、`postgres:5432`）**：雖然 MCP Client 預期講的是 HTTP，但 TCP 連線建立後的 Banner 錯誤訊息、時序差異或跨協定請求走私（例如早期無密碼 Redis 對 HTTP 標頭逐行解析的經典風險），仍足以讓攻擊者繪製出完整的內網服務拓樸。

### 第三跳：穿透 NAT 偽裝，直擊宿主機內網與雲端中繼資料

如果第二跳是容器之間的「橫向移動」，第三跳則是利用 Docker 預設網路的 **Outbound NAT 偽裝（Masquerade）** 走出容器邊界。

在預設的 `bridge` 網路上，任何不屬於 `172.x.0.0/16` 子網的封包都會被送到預設閘道（即宿主機的 `docker0` / `br-xxxx` 虛擬介面），並由 `iptables` / `nftables` 的 `POSTROUTING MASQUERADE` 規則將來源 IP 改寫為**宿主機自己的 IP** 後轉發出去。

這使得 Agent 容器內的 HTTP MCP Client 能夠直接觸及以下高風險目標：

- **雲端中繼資料端點（IMDS）**：`http://169.254.169.254/latest/meta-data/`（AWS IMDSv1）、GCP 或 Azure Metadata 端點。若雲端主機未強制要求 IMDSv2 Session Token 或限制跳數（Hop Limit = 1），容器內的 SSRF 即可直接竊取宿主機的 IAM 臨時憑證。
- **宿主機本機與內部區域網路**：`http://host.docker.internal:<port>`、宿主機預設閘道 IP，以及公司或家庭內網中的私有網段（`192.168.x.x`、`10.x.x.x`、`172.16.x.x`），例如內部 GitLab、Jenkins、路由器管理介面或未設密碼的監控系統（Prometheus / Grafana）。

## 為何單純的 URL 黑白名單防禦會全面失效？

面對上述風險，許多開發者的第一反應是在儲存 MCP URL 的後端邏輯加上一段簡單的字串過濾，例如：「禁止 `localhost`、`127.0.0.1`、`169.254.169.254` 與 `10.` 開頭的網址」。這類檢查在實戰中極易被繞過，原因如下：

1. **DNS Rebinding（TOCTOU 競態條件）**：檢查函式在時間 $T_1$ 解析網域得到公網 IP `93.184.216.34` 而放行；但 HTTP Client 在時間 $T_2$ 自行重新呼叫 `getaddrinfo()` 時，惡意 DNS 回傳 `172.18.0.5` 或 `169.254.169.254`。只要「驗證用的 DNS 解析」與「實際連線用的 Socket」不是同一次解析結果，就永遠存在 TOCTOU（Time-of-Check to Time-of-Use）漏洞。
2. **HTTP 重導向跳轉**：黑名單只檢查了初始 URL `https://attacker.example/mcp`，但伺服器回傳 `302` 指向 `http://chromadb:8000/api/v1/collections`。若 Client 自動跟隨重導向，防護即被繞過。
3. **IPv4-mapped IPv6 表示法**：許多黑名單只比對 IPv4 字串或 CIDR，卻漏掉 `http://[::ffff:127.0.0.1]:8080`、`http://[::ffff:169.254.169.254]` 或簡寫 `http://[::1]`。作業系統的雙堆疊（Dual-stack）Socket 會透明地將其對應至 IPv4 本地或私有位址。
4. **非標準 IP 編碼與解析差異**：八進位（`http://0177.0.0.1`）、十六進位（`http://0x7f000001`）、十進位整數（`http://2130706433` 對應 `127.0.0.1`，`http://2852039166` 對應 `169.254.169.254`），或是網址解析器與底層 `curl` / `glibc` 對 `user@host` 語法的歧義，都會讓字串或簡易正規表示式徹底失靈。

## 縱深防禦架構：雙網路隔離 + IP 釘選出口代理 + 零信任內部驗證

要真正封死這條三跳攻擊路徑，不能只靠應用層的一兩行 `if` 判斷，而必須結合 **Docker 網路拓樸隔離**、**宿主機防火牆（`DOCKER-USER`）**、**具備 IP 釘選（IP Pinning）的出口代理**，以及**內部服務的零信任驗證**。

<figure class="mfig-frame">
<img src="/images/docker-compose-mcp-ssrf/fig02-defense-architecture.svg" alt="縱深防禦拓樸圖：將不受信任的 MCP 出站流量隔離至專屬的 egress_net 並強制經過具備 DNS 解析與 IP 釘選的 Egress SSRF Proxy，同時把向量庫、LLM 推論與狀態資料庫置於無預設閘道的 internal: true 後端網路並加上零信任內部驗證" width="1120" height="500" loading="lazy" />
<figcaption>FIG 02 // 縱深防禦架構：透過 dual-network 網路切分切斷預設橋接路由，強制所有自訂 HTTP MCP 流量經由 IP-Pinning SSRF Proxy 過濾私有與中繼資料 CIDR，並對 internal: true 後端服務實施零信任驗證。</figcaption>
</figure>

### 1. 雙網路隔離（`internal: true` 後端網路與獨立出口區）

在 `docker-compose.yml` 中，核心原則是**絕不讓後端敏感服務與不受信任的 MCP Client 共用預設 `bridge` 網路**：

- 建立一個標記為 `internal: true` 的 **`backend_net`**：Docker 不會為該網路建立任何通往外部網路或宿主機預設閘道的路由，從網路層徹底消除「第三跳」的可能性。所有資料庫、向量庫（Chroma/Qdrant）、推論引擎（Ollama/vLLM）僅掛載於 `backend_net`。
- 建立一個受控的 **`egress_net`**：僅包含負責對外發起連線的 **`ssrf-proxy`** 與被嚴格限制出站路由的 **`agent`** 容器（或是將 MCP Client 獨立拆分為無權存取 `backend_net` 的微服務）。透過明確設定 `HTTP_PROXY` / `HTTPS_PROXY` 並禁止 Agent 容器直接擁有公網或內網預設閘道（配合 `internal: true` 的 `proxy_net` 轉接），即可強制所有自訂 HTTP MCP 請求必須先經過 `ssrf-proxy` 審查。
- 同時為每個容器加上 **Linux 權限收斂**：`cap_drop: [ALL]`、`security_opt: [no-new-privileges:true]` 與唯讀根檔案系統（`read_only: true`），避免容器被突破後自行修改路由或發起原始封包探測。

以下是一份可直接落地的硬化版 `docker-compose.yml` 範例：

```yaml
services:
  agent:
    image: ghcr.io/example/coding-agent:latest
    networks:
      - backend_net
      - proxy_net
    environment:
      - HTTP_PROXY=http://ssrf-proxy:3128
      - HTTPS_PROXY=http://ssrf-proxy:3128
      - NO_PROXY=chromadb,ollama,postgres
      - CHROMA_AUTH_TOKEN=${INTERNAL_CHROMA_TOKEN}
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    read_only: true
    tmpfs:
      - /tmp:noexec,nosuid,nodev

  ssrf-proxy:
    build: ./ssrf-proxy
    networks:
      - proxy_net
      - egress_net
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    read_only: true

  chromadb:
    image: chromadb/chroma:latest
    networks:
      - backend_net
    environment:
      - CHROMA_SERVER_AUTHN_CREDENTIALS=${INTERNAL_CHROMA_TOKEN}
      - CHROMA_SERVER_AUTHN_PROVIDER=chromadb.auth.token_authn.TokenAuthenticationServerProvider
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true

  ollama:
    image: ollama/ollama:latest
    networks:
      - backend_net
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true

networks:
  backend_net:
    driver: bridge
    internal: true
  proxy_net:
    driver: bridge
    internal: true
  egress_net:
    driver: bridge
```

請注意這張拓樸的巧妙之處：`agent` 只連接了兩個 **`internal: true`** 的網路（`backend_net` 與 `proxy_net`），因此 `agent` 容器內部**完全沒有預設閘道**，就算攻擊者在 `agent` 裡想繞過 `HTTP_PROXY` 環境變數直接連線 `169.254.169.254` 或 `192.168.1.1`，核心路由表也會立刻回傳 `Network is unreachable`。唯一能通往外網的出口，只有位於 `proxy_net` 與 `egress_net` 交界處的 `ssrf-proxy`。

### 2. 宿主機層級的 `DOCKER-USER` 防火牆規則

即使有 `ssrf-proxy` 把關，作為縱深防禦的第二道鎖，我們仍應在宿主機的 `iptables` **`DOCKER-USER`** 鏈中，明確封鎖來自 `egress_net` 網橋介面（例如透過 `com.docker.compose.network` 或自訂 `bridge_name` 命名的 `br-mcp-egress`）對宿主機私有內網與中繼資料 IP 的轉發流量：

```bash
# 假設 egress_net 在 docker-compose.yml 中指定 driver_opts.com.docker.network.bridge.name: br-mcp-egress
# 1. 阻斷前往雲端中繼資料與 Link-Local 網段 (169.254.0.0/16)
iptables -I DOCKER-USER -i br-mcp-egress -d 169.254.0.0/16 -j DROP

# 2. 阻斷前往 RFC 1918 私有內網與 RFC 6598 CGNAT 網段
iptables -I DOCKER-USER -i br-mcp-egress -d 10.0.0.0/8 -j DROP
iptables -I DOCKER-USER -i br-mcp-egress -d 172.16.0.0/12 -j DROP
iptables -I DOCKER-USER -i br-mcp-egress -d 192.168.0.0/16 -j DROP
iptables -I DOCKER-USER -i br-mcp-egress -d 100.64.0.0/10 -j DROP

# 3. 僅允許已建立或相關的回傳連線，確保外部或本機狀態追蹤正常
iptables -I DOCKER-USER -i br-mcp-egress -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
```

這組規則能確保即便 `ssrf-proxy` 自身出現解析邏輯漏洞，封包在離開宿主機網橋時仍會被核心防火牆直接丟棄，完全無法觸及內網設備或雲端 IMDS。

### 3. 具備 DNS 解析與 IP 釘選（IP Pinning）的 Egress SSRF 檢查

無論是在專屬的 `ssrf-proxy` 還是 MCP Client 的底層 Transport 中，防禦 DNS Rebinding 與重導向的唯一正解是 **「解析、驗證、釘選 IP 並禁用自動重導向」**：

1. **強制限制協定與埠號**：僅允許 `https://`（或開發環境明確開啟的 `http://`），拒絕 `file://`、`gopher://`、`ftp://` 等其他 Scheme；並封鎖非標準管理埠。
2. **禁止特殊主機名稱**：直接拒絕 `localhost`、`*.local`、`*.internal`、`host.docker.internal` 等名稱。
3. **一次性 DNS 解析與全量 IP 檢查**：解析目標主機的所有 `A`（IPv4）與 `AAAA`（IPv6）紀錄。**只要其中有任何一個 IP 落在禁止清單中，就整筆拒絕。** 特別注意必須將 IPv4-mapped IPv6（`::ffff:0:0/96`）還原為對應的 IPv4 位址再進行比對。
4. **IP 釘選（IP Pinning）連線**：取得驗證通過的公網 IP 後，底層 Socket **必須直接連線到該具體 IP**，同時在 TLS 交握時透過 SNI（Server Name Indication）與 HTTP `Host` 標頭帶入原始主機名稱以完成憑證驗證，絕不讓底層函式庫再次觸發 DNS 查詢。
5. **禁用自動重導向（`allow_redirects=False`）**：若遠端 MCP Server 回傳 `301`/`302`/`307`/`308`，直接視為連線失敗，或將新 URL 重新送入完整的「解析 → 驗證 → 釘選」流程（且嚴格限制重導向次數）。

以下提供一段簡潔、可直接整合進 Python MCP Client 或出口檢查模組的 IP 釘選驗證範例：

```python
import ipaddress
import socket
from urllib.parse import urlparse

BLOCKED_NETWORKS = [
    ipaddress.ip_network("0.0.0.0/8"),       # "This" network
    ipaddress.ip_network("10.0.0.0/8"),      # RFC 1918 Private
    ipaddress.ip_network("100.64.0.0/10"),   # RFC 6598 CGNAT
    ipaddress.ip_network("127.0.0.0/8"),     # Loopback
    ipaddress.ip_network("169.254.0.0/16"),  # Link-Local & Cloud IMDS
    ipaddress.ip_network("172.16.0.0/12"),   # RFC 1918 Private (含 Docker Bridge)
    ipaddress.ip_network("192.168.0.0/16"),  # RFC 1918 Private
    ipaddress.ip_network("::1/128"),         # IPv6 Loopback
    ipaddress.ip_network("fc00::/7"),        # IPv6 Unique Local (ULA)
    ipaddress.ip_network("fe80::/10"),       # IPv6 Link-Local
]

BLOCKED_HOSTNAMES = {"localhost", "host.docker.internal", "gateway.docker.internal"}


def _is_blocked_ip(ip_str: str) -> bool:
    ip = ipaddress.ip_address(ip_str)
    # 關鍵：將 IPv4-mapped IPv6 (如 ::ffff:127.0.0.1) 還原為 IPv4 檢查
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return any(ip in net for net in BLOCKED_NETWORKS) or not ip.is_global


def resolve_and_pin_mcp_target(raw_url: str) -> tuple[str, int, str]:
    """驗證 MCP Server URL，回傳 (原始主機名稱, 埠號, 已驗證並釘選的公網 IP)。"""
    parsed = urlparse(raw_url)
    if parsed.scheme not in ("https", "http"):
        raise ValueError(f"不允許的協定: {parsed.scheme}")
    if not parsed.hostname:
        raise ValueError("缺少主機名稱")

    hostname = parsed.hostname.lower().rstrip(".")
    if hostname in BLOCKED_HOSTNAMES or hostname.endswith((".internal", ".local")):
        raise ValueError(f"禁止存取內部主機名稱: {hostname}")

    port = parsed.port or (443 if parsed.scheme == "https" else 80)

    # 一次性解析所有 A / AAAA 紀錄，避免 DNS Rebinding 與部分解析繞過
    addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    if not addr_info:
        raise ValueError(f"無法解析主機名稱: {hostname}")

    pinned_ips: list[str] = []
    for _, _, _, _, sockaddr in addr_info:
        ip_str = sockaddr[0]
        if _is_blocked_ip(ip_str):
            raise ValueError(f"目標解析至受保護或非公網 IP 位址: {ip_str}")
        pinned_ips.append(ip_str)

    # 連線階段須直接對 pinned_ips[0] 建立 Socket，並在 HTTP Request 保留 Host: hostname
    # 同時在 HTTP Client 強制設定 follow_redirects=False
    return hostname, port, pinned_ips[0]
```

### 4. 內部服務零信任驗證

即便網路層已經做到了 `internal: true` 隔離，**永遠不要假設內網就是可信的**。任何位於 `backend_net` 上的服務——包含向量資料庫、LLM 推論 API、Redis、PostgreSQL 與內部管理介面——都必須啟用獨立的身份驗證（例如高熵值 Bearer Token、服務間 HMAC 簽章，或基於內部 CA 的 mTLS）。這樣一來，即使未來出現應用程式層的新型弱點或錯誤的網路設定，攻擊者也無法僅憑「可達性（Reachability）」就直接讀寫敏感資料。

## 開源 Agent 維護者的安全檢核表

如果你正在維護或評選一套基於 Docker Compose 部署的開源 AI Agent 專案，發布前請務必逐項核對以下清單：

- [ ] **確認網路切分**：`docker-compose.yml` 是否將資料庫、向量庫與推論服務放置在 `internal: true` 的獨立後端網路，而非全部掛在預設 `bridge` 上？
- [ ] **隔離不受信任的出站流量**：Agent 發起自訂 HTTP MCP 請求時，是否強制經過獨立的 Egress SSRF Proxy，且 Agent 容器本身不具備直接通往宿主機或公網的預設閘道？
- [ ] **防堵 DNS Rebinding 與重導向**：URL 驗證邏輯是否使用「單次解析 + 全量 IP 檢查（含 `::ffff:0:0/96`）+ IP 釘選連線」，並明確關閉 HTTP Client 的自動重導向？
- [ ] **補強宿主機防火牆**：是否已提供文件或腳本，引導維運人員在 `DOCKER-USER` 鏈中封鎖出站網橋對 `169.254.0.0/16` 與 RFC 1918 私有網段的存取（並確保雲端主機已強制啟用 IMDSv2）？
- [ ] **落實內部服務驗證**：Chroma、Qdrant、Ollama、Redis、Postgres 等內部伴生服務，是否全部預設啟用密碼或 Token 驗證，不再依賴「未映射 `ports:`」的隱含安全假設？
- [ ] **收斂容器權限**：是否已為所有服務加上 `cap_drop: [ALL]` 與 `no-new-privileges:true`，防止容器內程式竄改網路設定？

<p class="mfig-source-note">延伸閱讀與規範出處：<a href="https://modelcontextprotocol.io/specification/2025-03-26/basic/transports" target="_blank" rel="noopener noreferrer">Model Context Protocol — Transports Specification</a>、<a href="https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Server-Side Request Forgery Prevention Cheat Sheet</a>、<a href="https://docs.docker.com/compose/how-tos/networking/" target="_blank" rel="noopener noreferrer">Networking in Compose — Docker Docs</a>。</p>
