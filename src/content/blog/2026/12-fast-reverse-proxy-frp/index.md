---
title: "Fast Reverse Proxy (frp): Architecture, TOML Configuration, and Production Hardening"
description: "A practical engineering guide to Fast Reverse Proxy (frp): how its client/server control channel, yamux multiplexing, TOML configuration, STCP/XTCP modes, and built-in dashboard expose private services safely across NAT and CGNAT."
pubDate: 2026-12-10T03:36:57+01:00
category: "Engineering"
tags: ["frp", "Reverse Proxy", "NAT Traversal", "Networking", "Go", "Self-Hosted", "DevOps", "Tunneling"]
keywords: ["Fast Reverse Proxy (frp)", "frps frpc", "yamux Multiplexing", "NAT Traversal", "STCP XTCP", "TOML Configuration", "Go Networking", "Cloud Native Infrastructure", "DevOps Engineer", "Site Reliability Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Fast Reverse Proxy (frp) architecture guide showing frps, frpc, and NAT traversal tunneling"
---

# Fast Reverse Proxy (frp): Architecture, TOML Configuration, and Production Hardening

Exposing a service running inside a home lab, office LAN, or private VPC to the public internet usually hits an immediate wall: **Carrier-Grade NAT (CGNAT)**, residential routers without port forwarding, or restrictive corporate firewalls. **Fast Reverse Proxy (`frp`)** is an open-source, single-binary reverse proxy written in Go that solves this by reversing the connection direction—an internal client (`frpc`) dials out to a public server (`frps`) and keeps a persistent, multiplexed tunnel open so external traffic can flow back in safely.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/fatedier/frp" target="_blank" rel="noopener noreferrer">fatedier/frp on GitHub (v0.72.0)</a> · <a href="https://gofrp.org/en/" target="_blank" rel="noopener noreferrer">Official frp Documentation</a> · <a href="https://gofrp.org/en/docs/overview/" target="_blank" rel="noopener noreferrer">frp Overview &amp; Architecture</a> · <a href="https://gofrp.org/en/docs/features/common/configure/" target="_blank" rel="noopener noreferrer">frp Configuration Guide</a></p>

<figure class="mfig mfig-full"><img src="/images/fast-reverse-proxy-frp/fig01-frp-architecture-official.avif" alt="Official Fast Reverse Proxy (frp) architecture diagram showing frps on a public host, frpc behind NAT, and external users connecting through reverse-proxied ports" width="1200" height="670" loading="eager" /><figcaption>FIG 01 // Official frp architecture overview: frps listens on a publicly reachable host while frpc initiates outbound tunnels from behind NAT or firewalls (Source: gofrp.org / fatedier/frp).</figcaption></figure>

---

## 1. Why NAT, CGNAT, and Firewalls Block Inbound Traffic

In a traditional client-server deployment, an external user initiates a TCP or UDP connection directly to your service's public IP address and port. Inside most private networks, however, that direct path does not exist:

- **Stateful NAT and Routers:** Private hosts sit on RFC 1918 addresses (`10.0.0.0/8`, `192.168.0.0/16`). Without explicit port-forwarding rules, the router drops unsolicited inbound packets because no matching entry exists in its NAT state table.
- **Carrier-Grade NAT (CGNAT):** Many fiber, 4G/5G, and campus ISPs place thousands of subscribers behind a shared public IPv4 address (`100.64.0.0/10`). Even if you control your local router, you have no control over the ISP's upstream NAT gateway.
- **Egress-Only Firewalls:** Enterprise VPCs and edge networks frequently block all inbound ports while permitting outbound TCP/443 or TCP/7000 traffic.

`frp` sidesteps all three constraints by flipping who initiates the connection. Instead of waiting for inbound packets to reach the private host, **`frpc`** (running inside the private network) establishes an **outbound** connection to **`frps`** (running on a cheap cloud VM with a static public IP). Because the outbound handshake creates an active state entry in every intermediate NAT and firewall along the path, `frps` can forward external requests back down that established tunnel to your local service.

---

## 2. Client/Server Architecture, Control Channel, and Multiplexing

`frp` splits its runtime into two lightweight Go binaries—**`frps`** (server) and **`frpc`** (client)—and separates **control signaling** from **data plane traffic**.

<figure class="mfig mfig-full"><img src="/images/fast-reverse-proxy-frp/fig02-frp-tunnel-flow.svg" alt="Diagram of frp tunnel and control flow showing frpc dialing frps on bindPort 7000, yamux stream multiplexing, and workConn data forwarding to local services" width="960" height="520" loading="lazy" /><figcaption>FIG 02 // frp control and data flow: frpc authenticates over bindPort 7000, maintains heartbeats, and multiplexes workConn data streams via yamux (or KCP/QUIC/WebSocket) to forward public requests to local ports.</figcaption></figure>

### Control Channel (`bindPort = 7000`)

When `frpc` starts, it opens a persistent control connection to `frps` on `bindPort` (default `7000`). Over this channel, `frpc` authenticates, registers its configured proxies (such as an SSH port or HTTP virtual host), and exchanges periodic heartbeats to detect half-open network drops.

### Connection Multiplexing (`yamux`) and Work Connections

Opening a brand-new TCP connection for every incoming user request adds handshake latency and exhausts file descriptors under load. By default (`transport.tcpMux = true`), `frp` layers **[yamux](https://github.com/hashicorp/yamux)** stream multiplexing on top of the underlying transport:

1. **Public request arrives:** An external user connects to `frps` on a published port (e.g., `6000` for SSH or `80` for HTTP).
2. **Work connection signaling:** `frps` notifies `frpc` over the control channel that a new client session needs a backend stream.
3. **Multiplexed data stream:** `frpc` opens a logical `workConn` stream inside the existing `yamux` session (or pulls from a pre-warmed connection pool) and bridges bytes directly to `127.0.0.1:<localPort>`.

### Transport Protocols: TCP, KCP, QUIC, and WebSocket

`frp` decouples proxy semantics from the underlying wire transport (`transport.protocol`), letting you tune for hostile or high-latency networks:

| Transport | Underlying Protocol | Best Used For | Key Trade-off |
| :--- | :--- | :--- | :--- |
| **`tcp`** (default) | Raw TCP + optional `yamux` | General-purpose workloads on reliable links | Subject to TCP head-of-line blocking on lossy paths |
| **`kcp`** | UDP-based ARQ (KCP) | High-packet-loss or high-latency cross-region links | Higher bandwidth overhead (~10–20%) for faster retransmission |
| **`quic`** | UDP-based QUIC | Lossy links needing native stream multiplexing & 0-RTT/TLS | Requires UDP port reachability through ISP/firewalls |
| **`websocket`** / **`wss`** | HTTP/HTTPS Upgrade | Strict corporate proxies that only allow port 80/443 HTTP | Slightly higher framing overhead; traverses HTTP-only proxies |

---

## 3. Modern TOML Configuration (`v0.52.0+`)

Starting with **`v0.52.0`**, `frp` deprecated the legacy INI format in favor of **TOML** (with YAML and JSON also supported, and INI scheduled for full removal). Modern deployments up through **`v0.72.0`** should use `.toml` files exclusively for strict type checking and cleaner nested blocks.

### Server Configuration (`frps.toml`)

A production-ready `frps.toml` defines the control port, HTTP/HTTPS virtual-host listeners, token authentication, TLS enforcement, port allowlists, and the built-in Web Dashboard:

```toml
# frps.toml — Public server configuration
bindPort = 7000

# Virtual host ports for HTTP and HTTPS reverse proxying
vhostHTTPPort = 80
vhostHTTPSPort = 443

# Authenticate frpc clients with a shared secret (prefer env var in production)
auth.method = "token"
auth.token = "replace-with-strong-random-token"

# Enforce TLS on the control/tunnel connection between frpc and frps
transport.tls.force = true

# Restrict which remote ports clients are allowed to bind
allowPorts = [
  { start = 6000, end = 6020 },
  { start = 8000, end = 8100 },
]

# Built-in Web Dashboard (bind to localhost and tunnel or protect with auth)
webServer.addr = "127.0.0.1"
webServer.port = 7500
webServer.user = "admin"
webServer.password = "replace-with-dashboard-password"
```

Start the server:

```sh
./frps -c ./frps.toml
```

### Client Configuration (`frpc.toml`): SSH (`tcp`), Web (`http`), and Secret TCP (`stcp`)

On the private host, a single `frpc.toml` can declare multiple proxies simultaneously:

```toml
# frpc.toml — Private host client configuration
serverAddr = "203.0.113.10"
serverPort = 7000

auth.method = "token"
auth.token = "replace-with-strong-random-token"

# Match server TLS requirement and keep a small pool of pre-warmed streams
transport.tls.enable = true
transport.poolCount = 5

# 1. Expose local SSH (port 22) on public port 6000
[[proxies]]
name = "dev-ssh"
type = "tcp"
localIP = "127.0.0.1"
localPort = 22
remotePort = 6000

# 2. Expose a local web app (port 3000) via virtual-host HTTP routing
[[proxies]]
name = "internal-docs"
type = "http"
localIP = "127.0.0.1"
localPort = 3000
customDomains = ["docs.example.com"]

# 3. Expose PostgreSQL (port 5432) privately via STCP (zero public port opened)
[[proxies]]
name = "private-postgres"
type = "stcp"
secretKey = "replace-with-stcp-secret"
localIP = "127.0.0.1"
localPort = 5432
```

### Connecting to an `stcp` Service with a Visitor

Because `stcp` never opens a public port on `frps`, an authorized teammate runs a lightweight `frpc` **visitor** on their own laptop to bind the database locally:

```toml
# frpc-visitor.toml — Client-side visitor for STCP
serverAddr = "203.0.113.10"
serverPort = 7000

auth.method = "token"
auth.token = "replace-with-strong-random-token"
transport.tls.enable = true

[[visitors]]
name = "postgres-visitor"
type = "stcp"
serverName = "private-postgres"
secretKey = "replace-with-stcp-secret"
bindAddr = "127.0.0.1"
bindPort = 15432
```

Once running, `psql -h 127.0.0.1 -p 15432` connects through `frps` to the private PostgreSQL instance without ever exposing port `5432` or `15432` to the internet.

---

## 4. Proxy Modes Compared: TCP/HTTP vs. STCP vs. XTCP (P2P)

Choosing the right proxy type determines whether your service is publicly reachable, gated behind a shared secret, or routed peer-to-peer without burning cloud VM bandwidth.

<figure class="mfig mfig-full"><img src="/images/fast-reverse-proxy-frp/fig03-frp-proxy-modes.svg" alt="Comparison of frp proxy modes: public TCP/HTTP forwarding, encrypted STCP with visitor authentication, and XTCP peer-to-peer UDP hole punching" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // frp proxy modes: TCP/HTTP opens a public listener on frps, STCP relays encrypted traffic only to authenticated visitors, and XTCP uses frps for signaling before attempting direct P2P hole punching.</figcaption></figure>

| Proxy Mode | Public Port on `frps`? | Visitor Required? | Traffic Path | Typical Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **`tcp`** / **`udp`** | Yes (`remotePort`) | No | User → `frps` → `frpc` | SSH, game servers, raw TCP/UDP services |
| **`http`** / **`https`** | Shared (`80` / `443`) | No | User → `frps` (vhost) → `frpc` | Web apps, dashboards, webhooks routed by domain |
| **`tcpmux`** | Shared (`tcpmuxHTTPConnectPort`) | No (HTTP CONNECT / SNI) | User → `frps` → `frpc` | Multiplexing multiple SSH/TLS services on one port |
| **`stcp`** / **`sudp`** | **No** | Yes (`[[visitors]]` + `secretKey`) | Visitor `frpc` → `frps` → Server `frpc` | Admin panels, databases, private SSH without port scans |
| **`xtcp`** | **No** | Yes (`[[visitors]]` + `secretKey`) | Direct P2P (falls back to `stcp` if configured) | Large file transfers, remote desktop, high-bandwidth P2P |

> **Practical Note on `xtcp`:** `xtcp` relies on UDP hole punching (STUN-like NAT traversal) assisted by `frps`. It works reliably across full-cone and port-restricted NATs, but symmetric NATs or strict corporate firewalls can block direct P2P hole punching—so always plan an `stcp` fallback for mission-critical access.

---

## 5. Production Security and Observability

Exposing internal services through a public relay concentrates risk on `frps`. Treat `frps` as perimeter infrastructure and enforce defense-in-depth:

1. **Authenticate Every Client (`token` or `oidc`):** Never run `frps` without `auth.method`. For static environments, inject `auth.token` from environment variables (`{{ .Envs.FRP_TOKEN }}`) rather than committing secrets to disk. For dynamic multi-team setups, use `auth.method = "oidc"` so clients present short-lived JWTs from your identity provider.
2. **Enforce End-to-End Tunnel TLS:** Set `transport.tls.force = true` on `frps` so unencrypted `frpc` connections are rejected outright, and configure custom mTLS certificates (`certFile`, `keyFile`, `trustedCaFile`) when operating across untrusted networks.
3. **Restrict Port Ranges with `allowPorts`:** Without `allowPorts`, any compromised `frpc` can request arbitrary `remotePort` bindings on `frps`. Lock `allowPorts` down to the exact ranges your workloads need.
4. **Prefer `stcp` for Internal Tooling:** Public `tcp` ports (especially `22` or `6000` for SSH) attract continuous internet-wide port scanning and brute-force bots. Moving admin SSH, databases, and internal UIs to `stcp` eliminates public port exposure entirely.
5. **Observe Live Tunnels via the Web Dashboard:** `frp` ships with a built-in Web UI (`webServer.port = 7500`) that displays active proxy counts, per-proxy connection status, and real-time inbound/outbound traffic rates. Always bind `webServer.addr = "127.0.0.1"` and access it over an SSH tunnel or an authenticated reverse proxy rather than exposing port `7500` directly.

<figure class="mfig mfig-full"><img src="/images/fast-reverse-proxy-frp/fig04-frp-dashboard-official.avif" alt="Official frp Web Dashboard showing server overview, active TCP/HTTP/STCP proxy counts, client status, and traffic metrics" width="1200" height="582" loading="lazy" /><figcaption>FIG 04 // Built-in frps Web Dashboard: real-time visibility into connected clients, active proxy types, and per-tunnel traffic throughput (Source: gofrp.org / fatedier/frp).</figcaption></figure>

---

## Summary

`frp` remains one of the cleanest, lowest-overhead ways to bridge private services across NAT, CGNAT, and egress-only firewalls. By combining a persistent `bindPort` control channel with `yamux` multiplexing, modern TOML configuration (`v0.52.0+`), zero-port `stcp` tunnels, and strict TLS + `allowPorts` guardrails, you get predictable, observable remote access in a single self-hosted Go binary.

<p class="mfig-source-note"><strong>References &amp; Documentation:</strong> <a href="https://github.com/fatedier/frp" target="_blank" rel="noopener noreferrer">fatedier/frp on GitHub (v0.72.0)</a> · <a href="https://gofrp.org/en/" target="_blank" rel="noopener noreferrer">Official frp Documentation</a> · <a href="https://gofrp.org/en/docs/overview/" target="_blank" rel="noopener noreferrer">frp Overview &amp; Architecture</a> · <a href="https://gofrp.org/en/docs/features/common/configure/" target="_blank" rel="noopener noreferrer">frp Configuration Guide</a></p>
