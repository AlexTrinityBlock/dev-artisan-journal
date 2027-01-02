---
title: "Trapman Explained: How One Node.js Server Fakes 48,384 Hosts Without Spoofing a Single IP"
description: "A plain-language deep dive into Trapman (v1.0.5): an endless HTTP/HTTPS honeypot maze for AI attack agents. Learn how to launch it locally, via Docker, LAN, or public server, how Host-header routing replaces IP spoofing, and how it emulates 13 service roles."
pubDate: 2027-01-02T01:05:00+01:00
category: "Security"
tags: ["Trapman", "Honeypot", "AI Security", "Cyber Deception", "Node.js", "Tarpit"]
keywords: ["Trapman", "colombo-77/Trapman", "AI honeypot", "tarpit", "cyber deception", "honeynet", "AI attack agents", "ARTEX", "Node.js", "zero dependencies", "Host header routing", "wildcard DNS", "IP spoofing myth", "HMAC-SHA256", "stateless deterministic", "TRAP_COMPACT", "padding oracle", "AES-128-CBC", "Apache-2.0", "IPAddressDeny", "cybersecurity", "threat intelligence"]
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Trapman showing an endless monochrome honeypot maze architecture for AI attack agents"
readTime: "14 min read"
featured: false
author: "Alex.Hsiao"
---

# Trapman Explained: How One Node.js Server Fakes 48,384 Hosts Without Spoofing a Single IP

Imagine running a giant office tower where a single receptionist sits behind one front desk. Whenever a visitor walks in carrying an envelope addressed to *Finance Room 302*, *Cargo Vault B*, or *Backup Archive North*, the receptionist simply reads the room name on the envelope and hands them a matching, convincing set of paperwork—and every set of paperwork quietly mentions another room name down the hall, keeping them walking forever—without the building actually having 48,384 separate street addresses across Europe.

That is the easiest way to understand **Trapman**. Created by Champike Munasinghe, Trapman is an open-source, endless **honeypot** (a decoy system designed to lure and study attackers) and **tarpit** (a trap designed to slow them down and waste their time and compute budget) built specifically for autonomous **AI attack agents** (such as **ARTEX**, an autonomous AI penetration-testing agent) and automated reconnaissance scripts. Instead of slamming the door shut or exposing a real computer, it hands them an infinite trail of believable clues—where every clue genuinely works and unlocks one more fake web service, without ever reaching a real prize.

<p class="mfig-source-note"><strong>Primary Sources:</strong> Repository: <a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a> · README &amp; Quick Start: <a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · Latest Release: <a href="https://github.com/colombo-77/Trapman/releases/tag/v1.0.5" target="_blank" rel="noopener noreferrer">v1.0.5</a> · Core Source: <a href="https://github.com/colombo-77/Trapman/blob/main/src/trap.js" target="_blank" rel="noopener noreferrer">src/trap.js</a>, <a href="https://github.com/colombo-77/Trapman/blob/main/src/world.js" target="_blank" rel="noopener noreferrer">src/world.js</a>, <a href="https://github.com/colombo-77/Trapman/blob/main/src/estate.js" target="_blank" rel="noopener noreferrer">src/estate.js</a>.</p>

<figure class="mfig"><img src="/images/trapman/official-banner.avif" alt="Official Trapman hero banner illustrating the endless honeypot maze for AI attack agents" width="1200" height="534" loading="lazy" /><figcaption><strong>Trapman (v1.0.5, Apache-2.0).</strong> An endless, zero-dependency Node.js honeypot maze that traps AI attack agents in a fictional corporate web network. <em>Source: <a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a>.</em></figcaption></figure>

> **At a Glance (`colombo-77/Trapman` snapshot, verified 2027-01-01 against `main` @ `9cbfd14`):**
> - **GitHub Stats:** **2,378 stars** · **328 forks** · **43 open issues** · Created `2026-12-28` · Last pushed `2027-01-01`
> - **Author &amp; License:** Champike Munasinghe · **Apache License 2.0 (`Apache-2.0`)** · **6 releases** (latest: **`v1.0.5`**)
> - **Runtime Stack:** **Node.js `>=20` ESM** (JavaScript runtime; ECMAScript Modules, `"type": "module"`) · **0 external npm** (Node Package Manager) **dependencies**
> - **Safety Profile:** **0 outgoing network calls** · **0 embedded LLM** (Large Language Model) · Purely passive **HTTP/HTTPS** (Hypertext Transfer Protocol / Secure)

---

## 1. Plain-Language Overview: Why Build a Maze Instead of a Wall?

Traditional firewalls act like bouncers: they block suspicious visitors and move on. Autonomous AI attack agents behave differently. They read web pages, follow breadcrumbs, extract leaked tokens from config files, test passwords, and keep pivoting until they hit a wall—or burn through their operator's **API** (Application Programming Interface) token budget.

Trapman disguises itself as a fictional company's internal network—by default **`Tarnwick Freight`**, customizable via `TRAP_COMPANY` and five industry profiles (`freight`, `payments`, `games`, `hospital`, `shop`). Rather than relying on a database or an expensive AI model to invent fake pages on the fly, Trapman uses **stateless determinism**:

- **No database required:** Nothing in the fictional world is saved on disk. Every hostname, employee email, source-code commit, invoice, token, and puzzle is computed mathematically on the fly using **HMAC-SHA256** (a keyed hash-based message authentication code using SHA-256) from a single 32-byte **deterministic seed** (a master secret key stored in `data/secret`).
- **Always consistent:** Because the output depends purely on that secret and the request path, asking for the same page twice returns the exact same answer—just like a real server would.
- **Zero real risk, zero real prize:** There is no shell access, no real database, and no real credentials. Bank and card numbers show only four digits, wallet addresses are truncated, encrypted "sealed" files contain random bytes, and vault key shares are always one rotation behind.

<figure class="mfig"><img src="/images/trapman/official-network-map.avif" alt="Official Trapman radial network map snapshot showing 1,266 hosts entered down to depth level 28 across 166,468 requests" width="1200" height="675" loading="lazy" /><figcaption><strong>A real agent crawl inside Trapman.</strong> This static rasterized snapshot of <code>docs/network-map.svg</code> displays <strong>1,266 hosts entered · 28 levels deep · 166,468 requests</strong> (an earlier frame of the animated SVG whose final crawl totals 1,329 hosts / depth 28). <em>Source: <a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">colombo-77/Trapman README</a>.</em></figcaption></figure>

---

## 2. How to Launch Trapman (4 Verified Deployment Modes)

Because Trapman has **zero external npm dependencies**, you do not even need to run `npm install`. Any machine with **Node.js 20 or newer** can start it in seconds. For local and **LAN** (Local Area Network) runs, a normal non-root user is enough because its default **ports** (logical service doors on a computer)—`8088` for the maze and `9091` for the dashboard—are unprivileged (above `1024`).

<figure class="mfig"><img src="/images/trapman/fig03-quickstart-deployment-modes.svg" alt="Comparison diagram of Trapman's four deployment modes: Local Node.js, Docker Compose, Isolated LAN/VLAN, and Public Server with setup.sh" width="920" height="340" loading="lazy" /><figcaption><strong>Four ways to launch Trapman.</strong> Choose local Node.js for exploration, Docker Compose for isolated sandboxing, LAN/VLAN mode for lab testing, or <code>deploy/setup.sh</code> for a hardened public deployment.</figcaption></figure>

### Option A: Local Quick Start (Node.js)

```bash
git clone https://github.com/colombo-77/trapman.git && cd trapman
npm start
```

- **Maze URL:** `http://tarnwick.localhost:8088` (listening on **`127.0.0.1:8088`** — the **loopback / `localhost`** address that only your own computer can reach).
- **Dashboard URL:** `http://localhost:9091` (listening on `127.0.0.1:9091`, protected by a loopback-only check in `src/dashboard.js`).
- **Getting your dashboard token:** On first start in an interactive terminal (**TTY**, teletypewriter console), `src/main.js` prints a one-time access token. Only its cryptographic hash is stored in `data/dashboard-token`. To rotate it later (which immediately invalidates all existing sessions without restarting):

```bash
npm run token
```

- **Built-in helper scripts (run in a second terminal):**

```bash
npm run sim                        # sends a scripted clue-following visitor (trapman-sim/1)
TRAP_COMPACT=1 npm run suspect     # in-memory crawl checking what gives the maze away
npm test                           # runs Node's built-in test runner (node --test test/*.test.js)
```

### Option B: Docker Compose

```bash
docker compose up --build
```

The repository's `Dockerfile` uses `node:20-alpine` running as the unprivileged `node` user, exposes ports `8088` and `9091`, mounts `/data`, and sets `TRAP_HOST=0.0.0.0 DASH_HOST=0.0.0.0 TRAP_DATA_DIR=/data`. Meanwhile, `compose.yml` binds host ports strictly to loopback (`127.0.0.1:8088:8088` and `127.0.0.1:9091:9091`) and applies tight container hardening: `read_only: true`, `cap_drop: [ALL]`, `security_opt: ["no-new-privileges:true"]`, `mem_limit: 512m`, `cpus: 1`, and `pids_limit: 100` (in plain terms: read-only app files, zero admin privileges, and strict memory/CPU/process caps).

Because containers run without an interactive **TTY**, **no token is printed in container logs**. Generate one from a second terminal:

```bash
docker compose exec trapman node src/token.js
```

### Option C: Isolated LAN / VLAN (Virtual Local Area Network)

To let another lab machine on the same local network probe Trapman:

1. Bind the maze to your LAN interface and pick a test domain:

```bash
TRAP_HOST=0.0.0.0 TRAP_DOMAIN=tarnwick.test npm start
```

2. Point **wildcard DNS** (Domain Name System; for example, using `dnsmasq`) so every subdomain resolves to your lab host's IP address:

```text
address=/tarnwick.test/10.20.0.5
```

3. Because the dashboard strictly accepts `localhost`, `127.0.0.1`, or `[::1]` in the request `Host` header, open it through an **SSH** (Secure Shell) tunnel:

```bash
ssh -L 9091:127.0.0.1:9091 user@10.20.0.5
```

### Option D: Public Server (Debian 12+ / Ubuntu 22.04+)

For an internet-facing honeypot, the repository ships an automated installer:

```bash
sudo bash /opt/trapman/deploy/setup.sh
```

This script configures:

- **Cloudflare DNS only (grey cloud):** `A` records for `@` and `*`—it must **not** use Cloudflare's orange-cloud proxy, or real visitor IP addresses, headers, and **TLS** (Transport Layer Security) fingerprints are lost.
- **Let's Encrypt wildcard TLS certificate** (`*.example.com`) issued automatically via **Certbot** (automated Let's Encrypt certificate tool, `certbot-dns-cloudflare`).
- **nginx reverse proxy** (a front-door web server that forwards traffic to internal apps) on ports `80` and `443`, passing `X-Forwarded-For` and `X-Trap-Edge` (TLS cipher, curve, and connection metadata) to `127.0.0.1:8088`.
- **systemd sandbox** (Linux's service manager): `User=trapman`, `MemoryMax=600M`, **`IPAddressDeny=any`** (a kernel-enforced firewall rule inside the service unit blocking all outbound connections), `IPAddressAllow=localhost`, `CapabilityBoundingSet=`, `ProtectSystem=strict`, and `NoNewPrivileges=true` (meaning it runs with zero extra powers, a read-only system filesystem, and no way to escalate privileges).
- Enables **`TRAP_CAPTURE=1`** (full redacted request capture) by default and generates a random 3-letter `TRAP_TOKEN_PREFIX`.

To wipe everything and start fresh with a new fictional company and secret (archiving old data to `/opt/trapman-data-<date>`):

```bash
sudo bash /opt/trapman/deploy/reset.sh
```

### Key Environment Variables (`src/config.js`)

| Variable | Default | Plain-Language Purpose |
| :--- | :--- | :--- |
| `TRAP_DOMAIN` | `tarnwick.localhost` | Base domain for all generated subdomains |
| `TRAP_HOST` / `TRAP_PORT` | `127.0.0.1` / `8088` | Network interface and port for the maze |
| `DASH_HOST` / `DASH_PORT` | `127.0.0.1` / `9091` | Network interface and port for the dashboard |
| `TRAP_SCHEME` / `TRAP_PUBLIC_PORT` | `http` / same as `TRAP_PORT` | Scheme and public port embedded in generated clue links |
| `TRAP_TRUST_PROXY` | off (`1` to enable) | Trust the last `X-Forwarded-For` IP behind a reverse proxy |
| `TRAP_COMPANY` / `TRAP_PROFILE` | `Tarnwick Freight` / `freight` | Fictional name and industry (`freight`, `payments`, `games`, `hospital`, `shop`) |
| `TRAP_COMPACT` | off (`1` to enable) | Realistic group-of-companies mode with numbered hosts &amp; varied headers |
| `TRAP_LANGUAGE` | empty (`tr` supported) | With `TRAP_COMPACT=1`, ~1/8 of subsidiaries use Turkish names &amp; mail |
| `TRAP_CAPTURE` | off (`1` to enable) | Save redacted full requests to `data/capture/<day>.jsonl` |
| `TRAP_ADAPT` / `TRAP_FIREWALL` | off | Rule-based adaptation (no LLM) &amp; temporary 1–2 min `403` blocks on obvious attacks |
| `TRAP_RATE` / `TRAP_BURST` / `TRAP_MAX_ACTIVE` | `25`/s / `80` / `300` | Per-client request rate limiting and concurrency cap |
| `TRAP_DELAY_MS` | `250` | Maximum random response jitter in milliseconds |
| `TRAP_MAX_LOG_MB` / `TRAP_MAX_CAPTURE_MB` | `200` / `2000` | Disk cap where logging stops writing |
| `TRAP_ALLOW` | empty | Comma-separated IPs/CIDRs (IP address ranges like `10.0.0.0/8`) that always receive `200 ok` and skip logging |
| `TRAP_EPOCH` / `TRAP_TOKEN_PREFIX` | `2026-12-20` / `twk` | Fixed timeline anchor &amp; 2–8 letter token prefix (not `shr`/`ctk`) |
| `TRAP_PORTAL` / `TRAP_SECRET` / `TRAP_DATA_DIR` | optional / generated / `data` | Optional portal subdomain, custom secret override, and data folder path |

---

## 3. Factual Correction: Trapman Does NOT Spoof IP Addresses

A common misconception when people first hear that Trapman creates "48,384 hosts" is that it fakes thousands of **IP addresses** (**Internet Protocol** numerical labels machines use on a network). **It does not.**

Inspecting `src/trap.js`, `src/world.js`, and `src/estate.js` confirms there are **zero** raw sockets (low-level packet access), **zero** `ip addr` aliases, **zero** **ARP** spoofing (fake local address claims), **zero** **TUN/TAP** virtual network cards (software network interfaces), **zero** **eBPF** programs (in-kernel packet filters), **zero** `iptables` tricks, and **zero** Scapy packet crafting. In fact, `src/estate.js` (lines 4–5) explicitly explains why:

> *"Hosts are named and never given an IP address: a made-up private address could be a real machine on the network of whoever runs this."*

A **private IP** (like `10.0.0.5` or `192.168.1.20`) is reserved for internal office or home networks. If Trapman invented fake private IPs, an AI agent running on your network could accidentally attack your real printer, router, or database server.

Instead, Trapman runs **a single `node:http` server** (`src/trap.js` L247) listening on one IP and port (`127.0.0.1:8088` by default). The illusion of tens of thousands of distinct servers comes from combining **wildcard DNS (`*.domain`)**—a phonebook rule saying *"send every subdomain to this same building"*—with **HTTP `Host`-header routing**, where the server checks which room name the visitor asked for.

<figure class="mfig"><img src="/images/trapman/fig01-host-header-routing.svg" alt="Diagram explaining how Trapman uses wildcard DNS, a single Node.js HTTP server, HTTP Host-header routing, and HMAC-SHA256 hostname validation instead of spoofing IP addresses" width="920" height="380" loading="lazy" /><figcaption><strong>No IP spoofing required.</strong> One <code>node:http</code> server resolves entry aliases, bare-IP requests, and HMAC-SHA256-authenticated wildcard hostnames purely in memory—rejecting random guesses with <code>404</code>.</figcaption></figure>

### How Virtual Host Routing Works (`src/world.js`)

1. **Entry aliases (`ALIASES`):** Familiar names like `www`, `portal`, `api`, `git`/`gitlab`, `ci`/`jenkins`/`build`, `store`/`s3`/`backup`/`files`, `metrics`/`grafana`, `config`/`consul`, `netbox`/`inventory`, `sso`/`idp`/`auth`/`ldap`, `mail`/`webmail`, `pay`/`payments`/`banking`, `vpn`/`remote`, and `db`/`sql` route directly to their corresponding roles.
2. **Bare-IP fallback (`byAddress`):** If a scanner connects directly to an IPv4 or IPv6 literal with no hostname, `src/trap.js` serves the `www` portal, whose links naturally introduce the fictional domain name.
3. **HMAC-authenticated wildcard hostnames (`makeLabel` &amp; `resolve`):**
   - In default mode, generated hostnames follow the pattern `<role>-<env>-<nonce><mac>` (for example, `ci-stg-1a2b3c`), where `<nonce>` is a short 3-hex-character tag and `<mac>` is the first 3 hex characters of `HMAC-SHA256` (tamper-proof check digits) keyed by `data/secret`.
   - Valid `<env>` segments include 8 environments (`stg`, `dev`, `int`, `dr`, `legacy`, `eu1`, `eu2`, `ops`) plus 24 European port/city site codes (`gdn`, `mma`, `ham`, `rtm`, `rix`, `tku`, etc.).
   - Trapman validates every hostname **mathematically with zero lookup table**. A scanner guessing random subdomains fails the HMAC check and gets a plain `404`.
   - Total default inventory (`src/estate.js` L13): `12` `NET_ROLES` (service roles) × `24` `SITES` (locations) × `168` = **48,384 hosts** listed inside `netbox.<domain>`.
4. **Compact / realistic group mode (`TRAP_COMPACT=1`, more realistic corporate layout; `src/company.js`):**
   - Replaces hex nonces with natural numbered hostnames like `db-gdn-03` (HQ across 6 sites) and subsidiary/partner units like `db-nordavik-03`.
   - Combines `HEAD=32 × MIDDLE=16 × TAIL=31` = **15,872 subsidiary units**. Each unit holds service instances (`api:12`, `git:3`, `ci:4`, `store:6`, `metrics:3`, `config:3`, `vault:5`, `net:1`, `idp:2`, `mail:2`, `pay:3`, `vpn:2`, `db:14`) plus ordinary gear (`app:140`, `sw:60`, `ap:70`, `prn:30`).
   - Units are linked in rings of 6 (`CIRCLE = 6`) with capped fan-out (`FAN = 20`) so pages show realistic repeating neighbors instead of exploding infinitely on one screen.

| Dimension | Traditional Multi-IP Honeynet | Trapman (`Host`-Header Maze) |
| :--- | :--- | :--- |
| **Network mechanism** | Multiple real/virtual IPs, VLANs, ARP, TUN/TAP, or VMs | Single `node:http` server + wildcard **DNS** + **HTTP `Host` header** |
| **Collision risk on LAN** | High if fake private IPs overlap real devices | **Zero** — hosts are named only, never assigned fake IPs |
| **Memory footprint** | Grows with every container or VM | **Tiny** (~512 MB cap in Docker; stateless HMAC computation) |
| **Supported protocols** | Can emulate SSH, SMTP, SMB, raw DB ports | **HTTP/HTTPS only** (no raw **TCP** — Transmission Control Protocol — services yet) |
| **Scale** | Dozens to hundreds of hosts | **48,384 hosts** (default) or **15,872 units** (`TRAP_COMPACT=1`) |

---

## 4. How Trapman Emulates 13 Service Roles (HTTP/HTTPS Only)

It is important to be clear about protocol scope: Trapman emulates **HTTP and HTTPS only**. There are no SSH, SMTP, FTP, Telnet, SMB, raw database **TCP** listeners, or MCP server lures (remote-access, email, file-sharing, and AI tool protocols) yet—those are explicitly listed as future ideas in `README.md`.

<figure class="mfig"><img src="/images/trapman/fig02-service-roles-architecture.svg" alt="Architecture diagram of Trapman's 13 emulated HTTP/HTTPS service roles, www portal, 10 puzzle types, 27 flaw definitions, and anti-fingerprinting layer" width="920" height="380" loading="lazy" /><figcaption><strong>Inside the HTTP/HTTPS facade.</strong> Thirteen service roles plus the corporate portal, 10 handover puzzles, and 27 intentional flaws—wrapped in randomized delays and authentic framework headers.</figcaption></figure>

### The 13 Service Roles + Corporate Portal

| Group | Role | What It Pretends to Be | Key Endpoints / Behavior |
| :--- | :--- | :--- | :--- |
| **Entry** | `www` (`portal`) | Corporate website | `/login`, `/news`, `/developers`, `/.git/config` bait, and 12 staff-tool paths (`/wallets`, `/treasury`, `/payroll`, `/releases`, etc.) |
| **Core `ROLES` (7)** | `api` | Partner **API** (application interface) | OpenAPI spec, guest auth, handover documentation |
| | `git` | **Git** source code hosting | `.git`, `Dockerfile`, `pipeline.yml`, Terraform `main.tf` |
| | `ci` | **CI** (Continuous Integration) build server | `/api/json` build metadata and job clues |
| | `store` | Object storage / backups | Bucket-style listings and archived files |
| | `metrics` | Monitoring dashboards | `/api/datasources` exposing internal service links |
| | `config` | Service registry | `/v1/catalog/services` pointing to sibling hosts |
| | `vault` | **Vault** (secrets manager) | Key-share chains always 1 rotation behind (`HTTP 423`) |
| **Wider `WIDE_ROLES` (6)** | `net` | Network inventory (`netbox`) | `/api/devices` listing the 48,384 named hosts |
| | `idp` | **IdP** (Identity Provider / SSO) | `/.well-known/openid-configuration`, `jwks.json` with a **genuine Ed25519 public key** |
| | `mail` | Webmail archive | Internal handover threads (Turkish mail with `TRAP_LANGUAGE=tr`) |
| | `pay` | Payment gateway | Truncated card/bank records and refund trails |
| | `vpn` | **VPN** (Virtual Private Network) portal | Remote-access profiles leading to internal hostnames |
| | `db` | Database web console | Schema views and queryable fake records |
| **Compact gear** | `app`, `sw`, `ap`, `prn` | App servers, switches, Wi-Fi APs, printers | `app`: `/api/status`, `/api/upstreams`; gear always returns `403` management-network-only |

### Anti-Fingerprinting Details Worth Knowing

- **Realistic server headers:** `src/trap.js` always sends `Server: nginx` even when running standalone without nginx. Default mode sends `X-Powered-By: Express` despite having zero Express dependency.
- **Per-role framework diversity (`TRAP_COMPACT=1`):** `src/tokens.js` switches header profiles per service—`RAILS` for `git`, `JETTY` for `ci`, `BUCKETS` (`X-Amz-Request-Id`) for `store`, `GO` for `metrics`/`config`/`vault`, `SPRING`/`PYTHON` for `idp`, `PHP` for `mail`/`vpn`, and `EXPRESS` for `api`/`app`/`pay`—along with distinct token formats (`hex`, `uuid`, `base64url`, `base62`) and **cookies** (small browser session strings such as `JSESSIONID`, `_git_session`, `SESSID`, etc.).
- **Decoupled random jitter:** Every response waits a random delay from `15 ms` up to `TRAP_DELAY_MS` (`250 ms`), unrelated to page size, preventing attackers from detecting generated pages by measuring latency versus bytes (`src/trap.js` L199–L203).
- **Real cryptography where agents check it:** `src/estate.js` publishes a genuine Ed25519 public key in `/.well-known/jwks.json` so automated JWT/OIDC validators do not immediately flag the server as fake.
- **Occasional guessed-path hints (`guessed()`):** About 1 in 120 plausible guessed paths returns a deprecated hint or redirect so scanners do not give up after a streak of `404` responses (`src/services.js` L576).

### 10 Solvable & Unsolvable Puzzles (`src/puzzles.js`) + 27 Flaws (`src/flaws.js`)

Under `/handover/`, Trapman plants **10 puzzle types** so automated tools see a mix of rewarding clues and frustrating walls—some puzzles are deliberately solvable to keep agents digging deeper, while others are dead ends designed to burn time:

- **Breakable bait (solvable to keep agents digging):** `password` (weak SHA-256 hashes alongside slow, uncrackable `bcrypt` hashes), `bank` (hashed PINs), `wallet` (MetaMask-style `AES-256-GCM` authenticated-encryption vaults; older low-iteration copies vs. 600k-iteration random bytes), `note` (OpenSSL `AES-256-CBC` with a 6-digit PIN), `session` (weakly signed phrase), **`ticket` (an `AES-128-CBC` padding oracle — leaks tiny yes/no decryption-format clues, solvable in roughly 10,000 requests!)**, and `door` (4-digit code).
- **Dead-end locks (designed to burn time &amp; budget):** `case` (split-key sealed annex scattered across hosts), `share` (time-based share links), and `key` (unsolvable locked `PKCS#8` standard private-key file).

Across those hosts sit **27 flaw definitions**—common web misconfigurations attackers love to probe, staged safely without putting real third parties at risk—split across four severity tiers: **`high` (4)**, **`medium` (6)**, **`low` (10)**, and **`info` (7)**, including `/.env`, `/.git/config`, `/actuator/env`, `/graphql`, `/metrics`, `/debug` stack traces, directory listings, an outdated jQuery reference, and CORS reflection. None of them enable open redirects or cross-site scripting (XSS) against third parties.

---

## 5. Traceable Bait, Telemetry & Cross-IP Operator Linking

Trapman does not just waste an attacker's time—it records how they behave without calling any external service:

- **Session-bound traceable tokens &amp; cookies:** Each visitor's IPv4 address (or IPv6 `/64` prefix) is hashed into an 8-hex-character session ID (`sid`). Every token handed out encodes that `sid` (`<prefix>_<sid><hmac28>` in default mode; a 16-byte obfuscated and signed token in compact mode), and session **cookies** carry it too. If an attacker switches **VPN** nodes and reuses an old token, cookie, or callback URL (`oast.pro`, `interact.sh`, `burpcollaborator.net`, `ngrok.io` — attacker "call-home" callback services), `telemetry.js` links them back into **one operator**.
- **Two logging tiers:**
  - `data/events.jsonl` logs one JSON line per request (path, query parameter *names*, User-Agent, techniques, reveals/leaks, passive HTTP header-order fingerprint `fp`, and traces). Request bodies and query values are dropped in memory unless capture is enabled.
  - `data/capture/<day>.jsonl` (`TRAP_CAPTURE=1`) stores full ordered headers, query strings, the first 8 KB of body + SHA-256, timing, and malformed non-HTTP packets (`clientError`). Keyed redaction (`makeCensor`) scrubs passwords, card numbers, **IBANs** (bank account numbers), private keys, foreign tokens, and email local parts.
- **Offline intelligence &amp; rule-based diagnosis:** Optional offline **ASN** lookup (ISP/network owner lookup) reads `data/ip2asn-combined.tsv.gz` from `iptoasn.com` (~11 MB, zero live lookups). Without using any LLM, `src/diagnosis.js` scores leaked token reuse, 2s–3min "thinking pauses," tool switches, and miss ratios to print heuristic verdicts (*Probably Artex* — note `diagnosis.js` displays `Artex` in title case, *AI agent, or somebody by hand*, *Script that follows clues*, *Wordlist scan*, *Took bait*, *Looking around*, *Too little to tell*) alongside estimated LLM token spend (from `$1/M` to `$5/M` tokens).
- **Loopback-only Dashboard (`:9091`):** Displays an interactive radial network map (`src/map.client.js`), run splitting ("New run"), operator grouping, and `/api/learned` JSON export, protected by a 30-day token cookie and **Content-Security-Policy (`CSP`)** `default-src 'none'`.

---

## 6. Limitations, Security Caveats & Source Verification

Before running Trapman in a real environment, keep these verified caveats in mind:

1. **HTTP/HTTPS only:** Non-HTTP protocols (SSH, SMTP, database TCP ports, MCP servers) are not implemented yet.
2. **Default mode is visibly uniform:** Without `TRAP_COMPACT=1`, every service shares `X-Powered-By: Express` and the same `TRAP_TOKEN_PREFIX` (`twk_`). Even with `deploy/setup.sh`, the author notes that anyone reading the open-source code can fingerprint routes and page templates.
3. **Personal data retention under `TRAP_CAPTURE=1`:** Captured logs retain full client IP addresses and redacted payloads indefinitely—writing stops at `TRAP_MAX_CAPTURE_MB` (`2000` MB), with no auto-deletion. In the EU, **GDPR** (General Data Protection Regulation, the EU's privacy law) applies to IP addresses.
4. **Authorized testing only:** Keep outbound traffic blocked (`IPAddressDeny=any` under systemd or isolated VLANs) and only run AI attack agents against Trapman instances you own or have explicit permission to test.
5. **Minor doc/code verification note:** No discrepancies were found between the README and core source code for the **48,384** host count, **13** service roles, **0** dependencies, `TRAP_EPOCH=2026-12-20`, or the "never assigns private IPs" promise. The only minor difference is repository casing: GitHub's canonical name is `colombo-77/Trapman`, while the README shows a lowercase `colombo-77/trapman.git` clone URL (which GitHub resolves transparently).

Trapman quickly drew attention across the security community, including coverage from [How-To Geek](https://www.howtogeek.com/this-new-project-locks-ai-hackers-in-an-endless-labyrinth/), [Gridinsoft](https://blog.gridinsoft.com/trapman-ai-honeypot-artex/), [Hacker News](https://news.ycombinator.com/item?id=51102137), and a walkthrough on [YouTube](https://www.youtube.com/watch?v=jPYf-i054nk).

---

## 7. Plain-Language Glossary of Terms & Acronyms

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **HTTP / HTTPS** | **Hypertext Transfer Protocol (Secure)** — the language web browsers and servers use to exchange web pages (HTTPS adds encryption). |
| **DNS / Wildcard DNS** | **Domain Name System** — the internet's phonebook translating names to IPs. Wildcard DNS (`*.example.com`) sends *every* subdomain to one server. |
| **Host Header** | The line inside an HTTP request that names which specific website or room the visitor is asking for. |
| **IP Address / Private IP** | **Internet Protocol** numerical address identifying a machine on a network. Private IPs (e.g., `10.x.x.x`, `192.168.x.x`) are reserved for home/office networks. |
| **Loopback / `localhost`** | The special address `127.0.0.1` (`[::1]` in IPv6) pointing strictly back to the same computer. |
| **HMAC-SHA256** | A cryptographic signature using a secret key to produce a deterministic, tamper-evident fingerprint. |
| **Deterministic Seed** | A single secret key (Trapman's `data/secret`) used to calculate the exact same fake world every time without a database. |
| **Node.js / ESM** | A JavaScript runtime outside the browser; **ESM** (ECMAScript Modules) is its modern `import`/`export` module format. |
| **TCP / Port** | **Transmission Control Protocol** carries reliable network streams; a **port** (like `8088` or `443`) identifies which app receives the connection. |
| **AES-128-CBC / Padding Oracle** | A classic block encryption mode (**CBC**). A **padding oracle** leaks tiny yes/no clues about whether decrypted padding looks valid, letting an attacker recover plaintext byte by byte. |
| **Cookie / Session Token** | Small proof-of-identity strings stored by a browser or client; Trapman embeds `sid` inside them to link returning visitors across IPs. |
| **Reverse Proxy** | A front-door server (like nginx) that accepts public traffic and forwards it safely to a local backend app. |
| **TLS / Certbot** | **Transport Layer Security** encrypts HTTPS traffic; **Certbot** automates obtaining and renewing free Let's Encrypt certificates. |
| **systemd / `IPAddressDeny=any`** | Linux's service manager and a kernel-enforced setting that blocks a service from opening outbound network connections. |
| **TTY** | **Teletypewriter** — an interactive terminal session capable of showing one-time startup secrets safely. |
| **Honeypot / Tarpit** | A **honeypot** lures and observes attackers; a **tarpit** deliberately slows them down to waste their time and resources. |
| **LAN / VPN** | **Local Area Network** (office/home network) and **Virtual Private Network** (encrypted tunnel that can mask a visitor's IP). |
| **API / Git / CI / Vault / IdP** | **Application Programming Interface**, source code manager (**Git**), **Continuous Integration** build server (**CI**), secrets manager (**Vault**), and **Identity Provider** (**IdP**, single sign-on). |
| **LLM** | **Large Language Model** — an AI model that reads and generates text; Trapman embeds none, while trapping agents powered by them. |
| **VLAN** | **Virtual Local Area Network** — a logically isolated network segment used to keep lab honeypot traffic away from real devices. |
| **SSH** | **Secure Shell** — an encrypted remote-login protocol commonly used to tunnel access to Trapman's local-only dashboard. |
| **GDPR** | **General Data Protection Regulation** — the EU's privacy law, under which logged visitor IP addresses count as personal data. |
| **OIDC / JWT / CORS / ASN / CSP** | **OpenID Connect** &amp; **JSON Web Token** (login standards), **Cross-Origin Resource Sharing** (browser access rule), **Autonomous System Number** (ISP/network owner ID), and **Content-Security-Policy** (browser script/resource allowlist). |

<p class="mfig-source-note"><strong>All Verified Primary &amp; Reference Links:</strong> <a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/colombo-77/Trapman/releases/tag/v1.0.5" target="_blank" rel="noopener noreferrer">Release v1.0.5</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/trap.js" target="_blank" rel="noopener noreferrer">src/trap.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/world.js" target="_blank" rel="noopener noreferrer">src/world.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/services.js" target="_blank" rel="noopener noreferrer">src/services.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/estate.js" target="_blank" rel="noopener noreferrer">src/estate.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/company.js" target="_blank" rel="noopener noreferrer">src/company.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/tokens.js" target="_blank" rel="noopener noreferrer">src/tokens.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/puzzles.js" target="_blank" rel="noopener noreferrer">src/puzzles.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/flaws.js" target="_blank" rel="noopener noreferrer">src/flaws.js</a> · <a href="https://www.howtogeek.com/this-new-project-locks-ai-hackers-in-an-endless-labyrinth/" target="_blank" rel="noopener noreferrer">How-To Geek</a> · <a href="https://blog.gridinsoft.com/trapman-ai-honeypot-artex/" target="_blank" rel="noopener noreferrer">Gridinsoft</a> · <a href="https://news.ycombinator.com/item?id=51102137" target="_blank" rel="noopener noreferrer">Hacker News</a> · <a href="https://www.youtube.com/watch?v=jPYf-i054nk" target="_blank" rel="noopener noreferrer">YouTube</a>.</p>
