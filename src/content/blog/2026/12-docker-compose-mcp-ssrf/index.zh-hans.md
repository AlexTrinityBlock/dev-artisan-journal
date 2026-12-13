---
title: "Docker Compose 内的隐秘小径：自定义 HTTP MCP Client Agent 应用的安全启示"
description: "当开源 Docker Compose 架构的 Coding Agent 允许用户自定义 HTTP MCP Server 时，为何会形成直通容器内网服务与宿主机内网的三跳式 SSRF 攻击路径？深入拆解双网络隔离（internal: true）、IP 固定出口代理与零信任内部认证防御架构。"
pubDate: 2026-12-06T23:20:26+01:00
category: "Security"
tags: ["Docker Compose", "MCP", "SSRF", "AI Agents", "Network Security", "Zero Trust", "Containers"]
keywords: ["Docker Compose 安全", "Model Context Protocol (MCP)", "SSRF 横向移动", "双网络隔离", "零信任容器架构", "AI 安全", "DevSecOps", "Agentic AI", "安全架构师", "云原生安全"]
featured: false
author: "Alex Trinity"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "呈现 Docker Compose 内隐秘小径：自定义 HTTP MCP Client、SSRF 与内部横向移动的编辑封面"
---

越来越多的开源 Coding Agent 与 AI 工作流编排平台，采用一套看似轻量且标准的部署模板：一个 `docker-compose.yml` 文件，将 Agent 运行时、向量数据库、本地大模型推理引擎、后台管理界面与状态存储打包在一起，让开发者一条 `docker compose up -d` 即可跑通完整环境。为了让 Agent 能够接入外部工具与知识库，这些项目往往支持 **Model Context Protocol (MCP)**，并允许用户在界面或配置文件中自行填入远程 **HTTP MCP Server**（`Streamable HTTP` 或传统的 `HTTP+SSE`）地址。

<p class="mfig-source-note"><span class="mfig-source-label">核心参考规范</span> <a href="https://modelcontextprotocol.io/specification/2025-03-26/basic/transports">Model Context Protocol — Transports Specification</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html">OWASP Server-Side Request Forgery Prevention Cheat Sheet</a> · <a href="https://docs.docker.com/compose/how-tos/networking/">Networking in Compose — Docker Docs</a></p>

表面上看，这只是一个便捷的插件扩展能力；但从网络边界与信任模型审视，**允许用户或不可信 Prompt 触发自定义 HTTP MCP Client 请求，等同于把在容器内部发起任意出站 HTTP 请求的原语交给了外部输入**。一旦底层仍沿用 Docker Compose 的默认网络拓扑，一条横跨容器内部服务与宿主机内网的「隐秘小径」便随之敞开。

## 架构陷阱：当自定义 HTTP MCP Client 遇上默认 Compose 网络

在早期以 `stdio` 为主的 MCP 集成模式中，工具进程由本地子进程拉起，通信局限在标准输入输出管道内。而随着远程工具编排与多租户 SaaS 化普及，MCP 传输规范引入了基于 HTTP 的 `Streamable HTTP`（以及向后兼容的 `HTTP+SSE`）传输方式：Agent 作为 **MCP Client**，需要主动向用户配置的 URL 发起 `HTTP POST`、`GET`（建立 SSE 事件流）与携带自定义 Header 的请求。

对于单机本地工具而言，让用户填写 `http://...` 似乎天经地义；但在开源自托管的 Docker Compose 应用场景中，以下三个常见假设叠加在一起，就会制造出高危的 **服务端请求伪造（SSRF）** 放大器：

1. **「没写 `ports:` 就等于内网隔离」的错觉**：许多团队在编写 `docker-compose.yml` 时，只把主 Web 入口映射到宿主机端口，而将 `chromadb`、`ollama`、`redis`、`postgres` 或内部 `admin-ui` 保持无 `ports:` 暴露的状态，误以为外部无法触及这些服务。事实上，它们全部挂在同一个默认 `bridge` 网络中，彼此之间没有任何网络层隔离。
2. **内部服务普遍「裸奔」**：出于内网互信假设，Compose 栈内的向量数据库、本地推理服务与运维接口往往没有启用 Token 认证、mTLS 或请求签名。任何能到达该容器 IP 与端口的 HTTP 请求都可以直接读写数据甚至触发模型拉取与管理操作。
3. **Agent 容器同时具备出站 NAT 路由**：默认情况下，Docker Compose 创建的 `bridge` 网络会自动配置 `MASQUERADE` NAT 出站规则，使容器不仅能访问同网段的其他容器，还能经由宿主机内核路由表访问宿主机本地服务、企业内网（RFC 1918 私网段）以及云厂商元数据接口。

## 三跳攻击路径拆解：从 MCP URL 到容器内网与宿主机 LAN

当攻击者（或被 Prompt Injection 诱导的 Agent 上下文）向支持自定义 HTTP MCP Server 的 Coding Agent 传入恶意端点时，请求会在默认网络拓扑下完成一条清晰的三跳横向移动路径。

<figure class="mfig-frame">
  <img src="/images/docker-compose-mcp-ssrf/fig01-attack-path.svg" alt="三跳式 SSRF 攻击路径示意图：从不可信 MCP URL 输入出发，经默认 Docker Compose bridge 网络访问容器内部服务，并通过 NAT 伪装出站探测宿主机内网与云端元数据端点" width="1120" height="460" loading="eager" />
  <figcaption>图 1：默认 Docker Compose 网络下的三跳 SSRF 攻击路径——自定义 HTTP MCP Client 成为穿透容器内部未设防服务与宿主机内网的跳板。</figcaption>
</figure>

### 第一跳：不可信输入触发 MCP Client 发起请求

攻击入口既可以是用户在「添加 MCP Server」表单中直接填入的 URL，也可以是编码任务中潜伏的间接提示注入（例如恶意 GitHub Issue、PR 描述或第三方文档引导 Agent 临时连接某个外部工具端点），甚至是一个表面合法的公网 MCP URL——它先通过基础校验，随后利用 `HTTP 302` 重定向或 **DNS Rebinding** 将后续连接指向内部地址。

在这一跳中，Coding Agent 容器内的 MCP Client 运行时（无论是 `httpx`、`fetch`、`axios` 还是 Go `net/http`）会忠实地按照配置或响应指令发起 `POST /mcp` 或 `GET /sse` 请求。即便应用层在 UI 上对某些显式关键字做了提示，只要缺乏底层连接控制，请求就已经离开了应用安全边界。

### 第二跳：穿透共享 `bridge` 网络，直达未设防的容器内部服务

Docker Compose 在未显式声明 `networks` 时，会为整个项目自动创建一个名为 `<project>_default` 的 `bridge` 网络（通常位于 `172.16.0.0/12` 网段，如 `172.18.0.0/16`），并内置 Docker DNS 服务发现机制。这意味着 Agent 容器只需请求服务名，就能直接命中同栈内的所有 HTTP 服务：

- **向量数据库（如 `http://chromadb:8000/api/v1/collections` 或 Qdrant）**：攻击者可通过 MCP Client 的错误回显、响应摘要或盲注探测读取私有代码库 Embedding、删除集合或投毒 RAG 上下文。
- **本地 LLM 运行时（如 `http://ollama:11434/api/tags` 或 `/api/pull`）**：未启用鉴权的推理接口可被枚举已部署模型、消耗 GPU 资源，甚至被诱导从恶意源拉取自定义模型配置。
- **内部管理后台与监控面（如 `http://admin-ui:8080`、Metrics / Health 接口）**：许多自托管项目将仅限内部调用的管理 API 或状态面板直接绑定在默认桥接网络上，没有 `ports:` 暴露不代表容器之间不可达。
- **非 HTTP 状态存储的跨协议试探（如 `redis:6379`、`postgres:5432`）**：虽然标准 HTTP MCP Client 带有 HTTP 请求头，但部分无认证文本协议（如 Redis 对非法命令容错并继续解析后续行）在特定 Payload 构造下仍存在跨协议走私风险。

此时，「我们没有把这些容器的端口映射到宿主机」这一常见辩护完全失效——**攻击流量根本不需要经过宿主机端口映射，它直接在同一个二层/三层虚拟网桥内部完成投递**。

### 第三跳：借助默认 NAT 伪装（Masquerade），触及宿主机内网与云元数据

如果仅把风险理解为「Compose 内部容器互访」，依然低估了它的破坏半径。Docker 默认 `bridge` 网络为了给容器提供外网访问能力，会在宿主机 `iptables` / `nftables` 中写入源地址伪装（`MASQUERADE`）规则。当 Agent 容器向非本网段私网 IP 发起连接时，数据包会被宿主机内核转发并伪装成宿主机的源 IP，从而直抵：

- **云厂商实例元数据服务（IMDS）**：例如 `http://169.254.169.254/latest/meta-data/`（AWS IMDSv1）或各类云平台的元数据端点，可能导致 IAM 临时凭证、实例启动脚本或环境变量泄露。
- **宿主机回环与网关别名**：如配置了 `extra_hosts: ["host.docker.internal:host-gateway"]`，或直接探测宿主机在网桥上的网关 IP（例如 `172.18.0.1`），即可访问宿主机上仅监听 `0.0.0.0` 或桥接网卡的本地服务（本地数据库、开发调试端口、Docker Daemon 未加密端口等）。
- **企业或家庭局域网（`192.168.x.x`、`10.x.x.x`、`172.16.0.0/12`）**：在开发者本机或企业内网服务器上部署的开源 Agent，能够直接扫描同一局域网内的 GitLab、Jenkins、NAS、路由器管理页或内网微服务，形成典型的「内网穿透式 SSRF」。

## 为何单纯的 URL 黑白名单校验几乎必然失效

许多项目在收到 SSRF 漏洞报告后的第一反应，是在接收 MCP URL 时写一段正则或字符串黑名单：禁止 `localhost`、`127.0.0.1`、`169.254.169.254`、`10.*` 以及服务名 `chromadb`、`ollama`。然而，**基于字符串或请求前（Pre-flight）静态 DNS 检查的 URL 校验，在实战中极易被系统性绕过**：

| 绕过手法 | 原理拆解 | 为何静态 URL 校验失效 |
| :--- | :--- | :--- |
| **DNS Rebinding（DNS 重绑定）** | 恶意域名设置极短 TTL（如 `0s` 或 `1s`），首次解析返回合法公网 IP 通过校验，毫秒后实际发起连接时第二次解析返回 `127.0.0.1` 或 `172.18.0.5` | 校验逻辑与实际 HTTP Socket 建立连接使用两次独立的 DNS 解析（TOCTOU 竞态条件） |
| **HTTP `301` / `302` / `307` 重定向** | 初始 MCP URL 指向攻击者控制的公网服务器，校验完全合法；服务器返回 `Location: http://ollama:11434/api/tags` | 多数 HTTP Client 默认开启 `follow_redirects=True`，底层自动跟随跳转且不再经过上层 URL 校验函数 |
| **IPv4-mapped IPv6 映射地址** | 使用 `http://[::ffff:127.0.0.1]:8080`、`http://[::ffff:169.254.169.254]` 或 `http://[::1]` 等 IPv6 表示法 | 仅匹配 IPv4 字符串或仅解析 `A` 记录的校验器无法识别 IPv6 映射格式，但操作系统双栈 Socket 会将其路由至对应 IPv4 目标 |
| **八进制 / 十六进制 / 整数 IP 编码** | 使用 `http://0177.0.0.1`（八进制）、`http://0x7f000001`（十六进制）或十进制长整型 `http://2130706433`、`http://2852039166` | 简单字符串比对或非标准 URL 解析器无法将其归一化为标准点分十进制 IP，但底层 `getaddrinfo()` 与 HTTP 库能够正常解析并连接 |

此外，在云原生或企业环境中使用 `nip.io`、`sslip.io` 等泛解析域名（如 `10.0.0.5.nip.io`），也会轻松绕过只过滤裸 IP 字符串的规则。

## 纵深防御架构：双网络隔离、IP 固定出口代理与零信任认证

要彻底封堵这条三跳路径，不能依赖单点的正则过滤，而必须从**网络拓扑隔离**、**出口连接强制校验（IP Pinning）**、**内部服务零信任认证**与**容器最小权限**四个层面构建纵深防御体系。

<figure class="mfig-frame">
  <img src="/images/docker-compose-mcp-ssrf/fig02-defense-architecture.svg" alt="纵深防御架构图：Zone A 为不可信 MCP 出口区，Agent 仅通过具备 DNS 解析与 IP 固定校验的 Egress SSRF Proxy 访问公网；Zone B 为 internal: true 隔离后端区，所有内部服务强制执行 Bearer/mTLS/HMAC 零信任认证" width="1120" height="500" loading="lazy" />
  <figcaption>图 2：加固后的双网络隔离架构——将 MCP 外部出站流量收口至具备 IP 固定与 CIDR 拦截能力的 Egress SSRF Proxy，同时将所有内部状态与推理服务沉入 <code>internal: true</code> 无网关隔离网段并强制实施内部认证。</figcaption>
</figure>

### 1. 双网络隔离：`internal: true` 与独立的 MCP 出口边界

在 Docker Compose 中，最直接且低成本的架构改进，是彻底放弃单一默认 `bridge` 网络，显式划分两个职责截然不同的网络平面：

- **后端隔离平面（`backend_net`）**：设置 `internal: true`。Docker 不会为 `internal: true` 网络配置默认网关与外网 NAT 路由，处于该网络中的 `chromadb`、`ollama`、`redis`、`postgres` 既无法访问互联网，也无法向外主动建连。
- **出口代理平面（`egress_net`）**：专门用于承载需要访问公网外部 MCP Server 的流量。更好的实践是让主 Agent 不直接拥有外网路由能力，而是通过一个**无直连网关的受限网络**或专门的 **Egress SSRF Proxy** 转发所有自定义 HTTP MCP 请求。

以下是一份可直接落地的 `docker-compose.yml` 加固示例：

```yaml
services:
  ssrf-proxy:
    image: ghcr.io/your-org/egress-ssrf-proxy:latest
    restart: unless-stopped
    networks:
      - proxy_internal_net
      - wan_egress_net
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    read_only: true

  coding-agent:
    image: ghcr.io/your-org/coding-agent:latest
    depends_on:
      - ssrf-proxy
      - chromadb
      - ollama
    environment:
      # 强制所有自定义 HTTP MCP Client 流量走出口代理
      HTTP_PROXY: "http://ssrf-proxy:3128"
      HTTPS_PROXY: "http://ssrf-proxy:3128"
      # 仅豁免必须直连的内部服务域名（且内部服务已开启认证）
      NO_PROXY: "chromadb,ollama,postgres,redis"
      CHROMA_AUTH_TOKEN: "${CHROMA_AUTH_TOKEN}"
    networks:
      - proxy_internal_net
      - backend_net
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true

  chromadb:
    image: chromadb/chroma:latest
    environment:
      CHROMA_SERVER_AUTHN_CREDENTIALS: "${CHROMA_AUTH_TOKEN}"
      CHROMA_SERVER_AUTHN_PROVIDER: "chromadb.auth.token_authn.TokenAuthenticationServerProvider"
    networks:
      - backend_net
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true

  ollama:
    image: ollama/ollama:latest
    # 不暴露宿主机 ports:，仅在内部隔离网段可达，建议前方挂载轻量鉴权反代
    networks:
      - backend_net
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true

networks:
  # 完全无默认网关的内部后端网段
  backend_net:
    driver: bridge
    internal: true

  # Agent 与 SSRF Proxy 之间的无外网路由桥梁
  proxy_internal_net:
    driver: bridge
    internal: true

  # 仅允许 ssrf-proxy 挂载的公网出口网段
  wan_egress_net:
    driver: bridge
```

注意上述拓扑的关键设计：`coding-agent` 自身**不挂载 `wan_egress_net`**，它所连接的 `backend_net` 与 `proxy_internal_net` 均设置了 `internal: true`。即使攻击者在 Agent 容器内触发了任意网络原语或试图绕过 `HTTP_PROXY` 环境变量，容器内根本不存在通往 `169.254.169.254` 或宿主机局域网的默认路由。

### 2. 宿主机防火墙兜底：`DOCKER-USER` 链阻断内网探测

由于 `ssrf-proxy` 自身挂载在 `wan_egress_net` 上以访问公网 MCP Server，如果仅靠代理应用层过滤，一旦代理本身出现规则疏漏，容器仍可能经由宿主机 NAT 触及宿主机内网。为此，应在宿主机 `iptables` 的 `DOCKER-USER` 链中增加内核级出站防护（Docker 承诺不会覆盖 `DOCKER-USER` 链，重启后可配合 `iptables-persistent` 或 systemd 单元持久化）：

```bash
# 假设 wan_egress_net 对应的网桥或子网为 172.28.0.0/16，公网出口网卡为 eth0
# 1. 允许已建立的回程连接
iptables -I DOCKER-USER -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN

# 2. 阻断出口网段访问云元数据（169.254.0.0/16）与常见私网段（RFC 1918 / RFC 6598）
iptables -I DOCKER-USER -s 172.28.0.0/16 -d 169.254.0.0/16 -j DROP
iptables -I DOCKER-USER -s 172.28.0.0/16 -d 10.0.0.0/8 -j DROP
iptables -I DOCKER-USER -s 172.28.0.0/16 -d 172.16.0.0/12 -j DROP
iptables -I DOCKER-USER -s 172.28.0.0/16 -d 192.168.0.0/16 -j DROP
iptables -I DOCKER-USER -s 172.28.0.0/16 -d 100.64.0.0/10 -j DROP
```

### 3. 具备 DNS 解析与 IP 固定（IP Pinning）的 Egress SSRF 校验

为了彻底消灭 DNS Rebinding、HTTP `302` 重定向以及 IPv4-mapped IPv6 绕过，无论是集成在 Agent 内部的自定义 HTTP Transport，还是独立部署的 Egress SSRF Proxy，都必须遵循「**先解析并归一化所有 IP -> 校验每个 IP 均属于公网可路由单播地址 -> 锁定已校验 IP 建立 Socket 连接（IP Pinning）-> 禁用自动重定向**」的原则。

以下 Python 示例展示了如何基于标准库 `ipaddress` 与 `socket` 实现一套防绕过的 URL 校验与 IP 固定解析逻辑（同样适用于封装进 MCP Client 的自定义 `httpx.AsyncBaseTransport` 或出口代理）：

```python
import ipaddress
import socket
from urllib.parse import urlparse

BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "host.docker.internal",
    "gateway.docker.internal",
    "metadata.google.internal",
}

def _is_forbidden_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    """检查 IP 是否属于私网、回环、链路本地、保留或 IPv4-mapped 危险网段。"""
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped:
        ip_obj = ip_obj.ipv4_mapped

    # 覆盖 RFC 1918, 127.0.0.0/8, 169.254.0.0/16, fc00::/7, ::1, 0.0.0.0/8 等
    if (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    ):
        return True

    # 额外拦截 RFC 6598 CGNAT (100.64.0.0/10)
    if isinstance(ip_obj, ipaddress.IPv4Address) and ip_obj in ipaddress.ip_network("100.64.0.0/10"):
        return True

    return False

def resolve_and_pin_mcp_target(url: str) -> tuple[str, int, str]:
    """
    校验 MCP URL 合法性，解析目标域名并返回固定后的公网 IP（IP Pinning），
    避免后续请求发生二次 DNS 解析导致 DNS Rebinding。
    """
    parsed = urlparse(url)
    if parsed.scheme not in ("https", "http"):
        raise ValueError(f"Unsupported scheme: {parsed.scheme}")

    hostname = (parsed.hostname or "").strip().lower().rstrip(".")
    if not hostname or hostname in BLOCKED_HOSTNAMES:
        raise ValueError(f"Blocked hostname: {hostname}")

    port = parsed.port or (443 if parsed.scheme == "https" else 80)

    # 使用操作系统 getaddrinfo 一次性解析并归一化十六进制/八进制/IPv6 地址
    addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    if not addr_info:
        raise ValueError(f"DNS resolution failed for: {hostname}")

    pinned_ip: str | None = None
    for _, _, _, _, sockaddr in addr_info:
        raw_ip = sockaddr[0].split("%")[0]  # 去除 IPv6 Zone ID
        ip_obj = ipaddress.ip_address(raw_ip)
        if _is_forbidden_ip(ip_obj):
            raise ValueError(f"Blocked non-public IP resolved for {hostname}: {raw_ip}")
        if pinned_ip is None:
            pinned_ip = str(ip_obj)

    assert pinned_ip is not None
    return hostname, port, pinned_ip
```

在实际发起请求时，**务必使用返回的 `pinned_ip` 建立 TCP/TLS 连接**（同时保留原始 `hostname` 用于 TLS SNI 与 HTTP `Host` 请求头），并且显式设置 `follow_redirects=False`（若业务确需支持有限次重定向，则必须在每次 `30x` 跳转前重新执行 `resolve_and_pin_mcp_target()`）。在生产环境中，建议默认仅允许 `https://` 协议访问远程 MCP Server，进一步压缩内网明文 HTTP 服务被探测的可能。

### 4. 内部服务零信任认证与容器权限收敛

即使网络隔离已经到位，遵循纵深防御原则，内部服务也不应继续依赖「网络位置即信任」：

- **强制内部认证（Bearer / mTLS / HMAC）**：为 ChromaDB、Qdrant 等向量数据库配置强随机 Token；对于原生缺乏鉴权的本地模型运行时（如 Ollama）或自研内部微服务，在其前方挂载轻量级反向代理（如 Nginx 或 Caddy）校验 `Authorization: Bearer <INTERNAL_SECRET>` 或双向 TLS（mTLS）。这样即便某天因误配置将两个服务放进了同一桥接网段，无凭据的 SSRF 流量依然会被 `401 Unauthorized` 拒之门外。
- **收敛容器运行时权限**：在 `docker-compose.yml` 中为所有业务容器加上 `cap_drop: [ALL]`、`security_opt: ["no-new-privileges:true"]` 与只读根文件系统（`read_only: true`），避免容器内进程被利用后篡改本地路由、`/etc/hosts` 或进一步提权。

## 开源 Agent 维护者的安全检查清单

如果您正在维护或部署基于 Docker Compose 的开源 Coding Agent、RAG 平台或 MCP 编排器，上线前可对照以下清单快速自检：

- **传输层开关与协议限制**：自定义 HTTP MCP Client 是否默认要求 `https://`？是否明确禁用了 HTTP 客户端的自动重定向（`follow_redirects=False`）？
- **出口网络分离**：主 Agent 容器与状态/推理容器是否拆分了网络？`chromadb`、`ollama`、`redis`、`postgres` 等内部服务是否全部位于 `internal: true` 网络中？
- **IP 固定与全网段拦截**：出口代理或自定义 Transport 是否在连接前完成一次 DNS 解析并固定 IP，同时封锁了 `10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`、`100.64.0.0/10`、`127.0.0.0/8`、`169.254.0.0/16`、`fc00::/7` 及 `::ffff:0:0/96` 映射地址？
- **宿主机边界兜底**：宿主机 `DOCKER-USER` 链是否阻止了容器出口网段访问云元数据（`169.254.169.254`）及宿主机所属私网段？是否移除了不必要的 `host.docker.internal` 映射？
- **内部零信任凭据**：容器内部所有 HTTP API 是否均启用了独立于网络位置的认证机制（Token / HMAC / mTLS），且凭据通过环境变量或 Docker Secrets 注入而非硬编码？

在 AI Agent 快速接入外部生态的当下，MCP 极大地简化了工具扩展的工程复杂度，但也让「用户输入决定后端出站请求」成为常态。唯有把容器编排的默认便利性替换为显式的网络边界、IP 固定校验与内部零信任认证，才能真正堵住 Docker Compose 内的这条隐秘小径。

<p class="mfig-source-note"><span class="mfig-source-label">已验证参考资料汇总</span> <a href="https://modelcontextprotocol.io/specification/2025-03-26/basic/transports">Model Context Protocol — Transports Specification</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html">OWASP Server-Side Request Forgery Prevention Cheat Sheet</a> · <a href="https://docs.docker.com/compose/how-tos/networking/">Networking in Compose — Docker Docs</a></p>
