---
title: "Hidden Paths Inside Docker Compose: Security Implications for Custom HTTP MCP Client Agents"
description: "Why allowing users to configure custom HTTP MCP servers in a Docker Compose-based Coding Agent opens a 3-hop SSRF and lateral movement path into internal container services and host LAN—and how to lock it down with dual-network isolation, IP-pinned egress proxies, and zero-trust internal auth."
pubDate: 2026-12-06T23:20:26+01:00
category: "Security"
tags: ["Docker Compose", "MCP", "SSRF", "AI Agents", "Network Security", "Zero Trust", "Containers"]
keywords: ["Docker Compose Security", "Model Context Protocol (MCP)", "SSRF Lateral Movement", "Dual-Network Isolation", "Zero Trust Containers", "AI Security", "DevSecOps", "Agentic AI", "Security Architect", "Cloud Native Security"]
featured: false
author: "Alex Trinity"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating Hidden Paths Inside Docker Compose: Custom HTTP MCP Clients, SSRF, and Internal Lateral Movement"
---

Modern open-source Coding Agents and AI workspaces increasingly ship as single-command Docker Compose stacks. Alongside the core agent runtime, a typical `docker-compose.yml` spins up a vector database, a local LLM inference server, a relational state store, and an internal admin dashboard—all connected to Compose's implicit `default` bridge network. When you add support for user-configured **custom HTTP Model Context Protocol (MCP) servers** (`Streamable HTTP` or legacy `HTTP+SSE`), you inadvertently hand untrusted or compromised inputs a programmable HTTP client running *inside* that privileged internal network. Without strict egress isolation, Server-Side Request Forgery (SSRF) stops being an accidental bug and becomes an architectural feature.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://modelcontextprotocol.io/specification/2025-03-26/basic/transports">Model Context Protocol — Transports Specification</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html">OWASP Server-Side Request Forgery Prevention Cheat Sheet</a> · <a href="https://docs.docker.com/compose/how-tos/networking/">Networking in Compose — Docker Docs</a></p>

## The Architectural Trap: When "User-Supplied MCP URL" Means Built-In SSRF

In the [Model Context Protocol Transports Specification](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports), remote tool servers communicate over **Streamable HTTP** (an `HTTP POST` endpoint for JSON-RPC messages paired with optional Server-Sent Events streams) or the earlier `HTTP+SSE` transport. For an agent platform, supporting custom HTTP MCP servers is a major usability win: users paste a URL into settings, a `.mcp.json` file, or a workspace config, and the agent immediately connects to external tools.

The security trap emerges from **where** that HTTP MCP client executes.

In a typical self-hosted Docker Compose deployment, the agent container sits on the same flat bridge network as every supporting service in the stack. Maintainers routinely omit `ports:` on internal containers—assuming that because `chromadb`, `ollama`, or `admin-ui` are not bound to `0.0.0.0` on the host, they are private and unreachable. That assumption only holds against external internet traffic. To the agent container, every service on the shared Compose network is one DNS lookup away, and every host-reachable IP on the corporate LAN or cloud metadata plane is reachable via Docker's outbound NAT masquerade.

<figure class="mfig-frame">
  <img src="/images/docker-compose-mcp-ssrf/fig01-attack-path.svg" alt="3-hop SSRF and lateral movement attack path from a custom HTTP MCP client inside Docker Compose to internal container services and host LAN or metadata endpoints" width="1120" height="460" loading="eager" />
  <figcaption><strong>Figure 1.</strong> The 3-hop SSRF pivot: an untrusted MCP URL or redirect drives the Agent's HTTP MCP client across the shared Compose bridge network (<code>172.x.0.0/16</code>) into unauthenticated internal containers and out through Docker NAT to host LAN and cloud metadata endpoints.</figcaption>
</figure>

## Dissecting the 3-Hop Attack Path

When a user—or a prompt-injected repository config—supplies a malicious MCP server URL, the resulting network traversal unfolds across three distinct hops.

### Hop 1: Triggering the Agent's HTTP MCP Client

The entry point is any code path where the agent resolves and connects to an arbitrary HTTP/HTTPS endpoint:

- **Direct internal URLs:** A user or workspace config specifies `http://chromadb:8000/api/v1/collections` or `http://169.254.169.254/latest/meta-data/` as an MCP endpoint.
- **HTTP `302` redirects:** A seemingly benign public MCP server (`https://tools.example.com/mcp`) returns `302 Found` pointing to `http://ollama:11434/api/tags` or `http://host.docker.internal:8080/admin` during handshake or tool invocation.
- **DNS rebinding:** A custom domain resolves to a public IP during initial validation, then flips its `A` record (`TTL=0`) to `127.0.0.1` or `172.18.0.4` when the MCP client opens the actual TCP socket.

Even if the target does not speak valid JSON-RPC over MCP, the HTTP client still dispatches the `POST` or `GET` request, delivers headers and bodies, and often surfaces status codes, connection timings, or response snippets back into the agent's logs or error messages—giving an attacker both **blind state-changing SSRF** and **partial or full response exfiltration**.

### Hop 2: Container-to-Container Lateral Movement on the Default Bridge

By default, Docker Compose creates a single `bridge` network (`<project>_default`) and attaches every service defined in `docker-compose.yml` to it. Docker's embedded DNS server (`127.0.0.11`) resolves every container's service name directly to its private `172.x.0.0/16` address.

Because maintainers assume "no `ports:` means private," internal services in Compose stacks frequently run with **zero authentication**:

- **Vector databases (`chromadb:8000`, `qdrant:6333`):** Unauthenticated HTTP APIs allow reading embedded proprietary codebases, deleting collections, or poisoning RAG retrieval chunks.
- **Local LLM runtimes (`ollama:11434`, `vllm:8000`):** Exposed HTTP endpoints allow triggering expensive inference, pulling/deleting models, or probing loaded weights and prompts.
- **Internal admin UIs (`admin-ui:8080`, `flower:5555`):** Management dashboards without auth headers become reachable for configuration tampering or credential harvesting.
- **TCP data stores (`redis:6379`, `postgres:5432`):** Even non-HTTP services can be probed for port existence or targeted via protocol smuggling if the HTTP client or underlying runtime permits raw headers or line-oriented payloads.

### Hop 3: Escaping the Container via Outbound NAT Masquerade

A container on a standard Docker bridge network does not stop at the bridge subnet. Unless the network is explicitly marked `internal: true`, Docker configures a default gateway and `MASQUERADE` NAT rules on the host. When the Agent's MCP client requests an IP outside `172.x.0.0/16`, the Linux kernel routes the packet out of the host's primary interface:

- **Cloud instance metadata (`169.254.169.254`):** On AWS (IMDSv1), GCP, or Azure, an unguarded `GET` or `POST` from the container can harvest IAM role credentials or instance identity tokens.
- **Host-bound services (`host.docker.internal` or host bridge IP):** Developer tools, local Docker socket proxies, or host-only admin panels bound to the host's bridge/LAN interface become reachable.
- **Corporate or home LAN (`10.0.0.0/8`, `192.168.0.0/16`, `172.16.0.0/12`):** Internal NAS devices, router admin interfaces, CI runners (Jenkins/GitLab), and staging databases on the host's private network are exposed to the container's egress path.

## Why Naive URL Allow/Deny Lists Fail

A common first instinct is to validate the MCP URL in application code using a regex or string check—blocking `localhost`, `127.0.0.1`, or `169.254.169.254` before calling `fetch()`. As documented in the [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), naive URL filters fail systematically against four classic bypasses:

1. **DNS Rebinding (`TTL=0`):** Checking `dns.lookup(hostname)` in middleware and then letting `fetch(url)` perform its own second DNS lookup creates a Time-of-Check to Time-of-Use (TOCTOU) race. An authoritative DNS server returns `93.184.216.34` on the first query and `172.18.0.5` on the second.
2. **HTTP Redirects (`301`, `302`, `307`, `308`):** Most HTTP clients follow redirects automatically by default. Validating the initial URL `https://public-mcp.attacker.test` passes cleanly, while the `Location: http://chromadb:8000/api/v1/collections` header redirects the socket straight into the internal network without re-running URL validation.
3. **IPv4-Mapped IPv6 Addresses:** A filter that checks IPv4 CIDR ranges misses `http://[::ffff:127.0.0.1]/` or `http://[::ffff:169.254.169.254]/`, as well as shorthand IPv6 loopback `http://[::1]/` and unique local addresses (`fc00::/7`).
4. **Alternative IP Encodings:** URL parsers and OS `inet_aton` implementations often normalize octal (`http://0177.0.0.1/`), hexadecimal (`http://0x7f000001/`), or decimal integer (`http://2130706433/`) notations into `127.0.0.1` after naive string matching has already approved the hostname.

## Defense-in-Depth Architecture

Securing a Docker Compose agent that supports custom HTTP MCP servers requires separating **network topology**, **egress enforcement**, and **internal service identity**. No single layer should be trusted alone.

<figure class="mfig-frame">
  <img src="/images/docker-compose-mcp-ssrf/fig02-defense-architecture.svg" alt="Hardened Docker Compose topology with dual-network isolation (internal: true backend zone), an IP-pinned egress SSRF proxy, and zero-trust internal authentication" width="1120" height="500" loading="lazy" />
  <figcaption><strong>Figure 2.</strong> Defense-in-depth topology: the Agent / MCP Client is dual-homed between an untrusted <code>egress_net</code> routed exclusively through an IP-pinned SSRF proxy and an <code>internal: true</code> backend network protected by per-request bearer or mTLS authentication.</figcaption>
</figure>

### Pattern 1: Dual-Network Isolation (`internal: true`) + IP-Pinned Egress Proxy

First, eliminate the flat default network. In [Docker Compose networking](https://docs.docker.com/compose/how-tos/networking/), setting `internal: true` on a network removes its default gateway and blocks all routing to the host LAN and public internet. Place all sensitive internal services (`chromadb`, `ollama`, `postgres`, `redis`) exclusively on `backend_net` (`internal: true`).

Second, route all custom HTTP MCP traffic through a dedicated **Egress SSRF Proxy** (such as a hardened Envoy, Smokescreen, or custom Node/Go proxy) sitting on `egress_net`. Rather than giving the agent unrestricted outbound NAT, the agent sets `HTTP_PROXY` / `HTTPS_PROXY` to the proxy, and only the proxy container holds outbound WAN access—or, better yet, `egress_net` itself is isolated from `backend_net` so the proxy can **never** resolve or route to `chromadb` or `ollama` even if bypassed.

Here is a hardened `docker-compose.yml` skeleton implementing dual-network partitioning:

```yaml
services:
  agent:
    image: ghcr.io/example/coding-agent:latest
    environment:
      HTTP_PROXY: http://ssrf-proxy:3128
      HTTPS_PROXY: http://ssrf-proxy:3128
      NO_PROXY: chromadb,ollama,postgres
      CHROMA_AUTH_TOKEN: ${CHROMA_AUTH_TOKEN:?required}
    networks:
      - egress_net
      - backend_net

  ssrf-proxy:
    image: ghcr.io/example/ssrf-egress-proxy:latest
    networks:
      - egress_net
      - wan_net

  chromadb:
    image: chromadb/chroma:latest
    environment:
      CHROMA_SERVER_AUTHN_CREDENTIALS: ${CHROMA_AUTH_TOKEN:?required}
      CHROMA_SERVER_AUTHN_PROVIDER: chromadb.auth.token_authn.TokenAuthenticationServerProvider
    networks:
      - backend_net

  ollama:
    image: ollama/ollama:latest
    networks:
      - backend_net

networks:
  backend_net:
    driver: bridge
    internal: true
  egress_net:
    driver: bridge
    internal: true
  wan_net:
    driver: bridge
```

Notice the critical detail: both `backend_net` and `egress_net` are `internal: true`. The `agent` container has **no direct route to the internet or the host LAN**. Its only path to external MCP servers is through `ssrf-proxy`, which bridges `egress_net` and `wan_net`—and `ssrf-proxy` is *not* attached to `backend_net`, so it cannot reach internal databases or LLM runtimes.

Inside the proxy (or an in-process MCP HTTP client transport), **IP pinning** closes the DNS rebinding and redirect gaps. You resolve DNS once, validate every returned IP against blocked CIDR ranges (handling IPv4-mapped IPv6), disable automatic redirects, and pass the **validated IP directly** to the TCP socket while preserving the `Host` header and TLS `servername` (SNI):

```typescript
import dns from "node:dns/promises";
import https from "node:https";
import net from "node:net";
import ipaddr from "ipaddr.js";

const BLOCKED_RANGES = new Set([
  "unspecified", "broadcast", "multicast", "linkLocal",
  "loopback", "private", "uniqueLocal", "carrierGradeNat", "reserved"
]);

function assertPublicIp(rawIp: string): string {
  let addr = ipaddr.parse(rawIp);
  if (addr.kind() === "ipv6" && (addr as ipaddr.IPv6).isIPv4MappedAddress()) {
    addr = (addr as ipaddr.IPv6).toIPv4Address();
  }
  if (BLOCKED_RANGES.has(addr.range())) {
    throw new Error(`Blocked non-public target IP: ${addr.toString()}`);
  }
  return addr.toString();
}

export async function safeMcpFetch(targetUrl: string): Promise<Response> {
  const url = new URL(targetUrl);
  if (url.protocol !== "https:") {
    throw new Error("Custom MCP servers must use HTTPS");
  }

  const records = await dns.lookup(url.hostname, { all: true });
  if (records.length === 0) throw new Error("DNS resolution failed");
  const pinnedIp = assertPublicIp(records[0].address);

  // Pin the socket to the validated IP while preserving SNI and Host
  const agent = new https.Agent({
    lookup: (_host, _opts, cb) => cb(null, pinnedIp, net.isIP(pinnedIp))
  });

  // Disable automatic redirect following to prevent 302 internal pivots
  return fetch(url.toString(), {
    redirect: "error",
    // @ts-expect-error Node dispatcher/agent binding
    agent
  });
}
```

### Pattern 2: Host-Level `DOCKER-USER` Firewall Rules

Even with an egress proxy, a defense-in-depth deployment should never rely solely on container-level proxy configuration. If a vulnerability in the agent runtime allows spawning a subprocess that ignores `HTTP_PROXY`, or if `wan_net` is attached to any container that processes untrusted input, the host kernel's `DOCKER-USER` iptables chain is your last line of defense against LAN and metadata pivoting:

```bash
# Block Docker bridge egress to cloud metadata and RFC 1918 private ranges
# Replace eth0 with your host's primary uplink interface
iptables -I DOCKER-USER -i br-+ -d 169.254.0.0/16 -j DROP
iptables -I DOCKER-USER -i br-+ -d 10.0.0.0/8 -j DROP
iptables -I DOCKER-USER -i br-+ -d 172.16.0.0/12 -j DROP
iptables -I DOCKER-USER -i br-+ -d 192.168.0.0/16 -j DROP
```

These rules drop packets originating from any Docker bridge interface (`br-+`) destined for link-local metadata (`169.254.0.0/16`) or private RFC 1918 subnets before NAT masquerading can forward them onto the host LAN. (If your Compose stack legitimately needs to reach a specific host-side service, insert an explicit `ACCEPT` rule for that exact IP and port *above* the `DROP` rules.)

### Pattern 3: Zero-Trust Internal Service Authentication

Network isolation shrinks the blast radius, but **zero-trust internal authentication** ensures that even if an attacker reaches an internal port—via a misconfigured network or an unpatched runtime—they cannot read or mutate state.

Every internal HTTP service in `backend_net` should require cryptographic proof of identity:

- **Vector stores & databases:** Enable built-in token or password authentication (e.g., `CHROMA_SERVER_AUTHN_CREDENTIALS`, Qdrant `api_key`, Redis `requirepass`, Postgres SCRAM-SHA-256) and fail closed if the environment variable is unset (`${TOKEN:?required}`).
- **Local LLM runtimes without native auth:** Place Ollama or vLLM behind an internal lightweight reverse proxy (Caddy or Nginx) on `backend_net` that validates a shared `Authorization: Bearer <token>` or mTLS client certificate, and never bind the unauthenticated upstream port to the shared network.
- **Short-lived HMAC / mTLS for agent-to-service calls:** For internal admin APIs or tool runners, validate an HMAC-SHA256 request signature or mTLS client certificate rather than trusting source IP addresses.

## Security Checklist for Open-Source Agent Maintainers

Before shipping custom HTTP MCP server support in a Docker Compose application, audit your stack against these six controls:

| Control Area | Vulnerable Default | Hardened Requirement |
| :--- | :--- | :--- |
| **Compose Networks** | Single implicit `default` bridge for all services | Separate `backend_net` (`internal: true`) and `egress_net` (`internal: true`) |
| **MCP HTTP Egress** | Direct `fetch()` from the agent container | Route via `HTTP_PROXY` to an isolated SSRF proxy on `wan_net` |
| **DNS & Redirects** | Regex/string URL check + default `redirect: "follow"` | Resolve DNS once, validate all IPs (incl. `::ffff:`), pin IP, set `redirect: "error"` |
| **Transport Security** | Allows `http://` and arbitrary ports | Enforce `https://` for remote MCP servers; restrict to standard ports (`443`) |
| **Host Firewall** | Unrestricted Docker outbound NAT masquerade | `DOCKER-USER` rules dropping `169.254.0.0/16` and RFC 1918 egress |
| **Internal Services** | Unauthenticated `chromadb`, `ollama`, `admin-ui` | Mandatory Bearer token, API key, or mTLS on every `backend_net` service |

Supporting user-defined HTTP MCP servers is essential for extensible AI agents, but in a Docker Compose environment, an unrestricted HTTP client is effectively an internal network scanner. By combining `internal: true` network partitioning, IP-pinned egress filtering, host-level `DOCKER-USER` rules, and authenticated internal APIs, you can give users the flexibility of remote MCP tools without exposing your stack's soft interior.

<p class="mfig-source-note"><strong>References &amp; Specifications:</strong> <a href="https://modelcontextprotocol.io/specification/2025-03-26/basic/transports">Model Context Protocol — Transports Specification</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html">OWASP Server-Side Request Forgery Prevention Cheat Sheet</a> · <a href="https://docs.docker.com/compose/how-tos/networking/">Networking in Compose — Docker Docs</a></p>
