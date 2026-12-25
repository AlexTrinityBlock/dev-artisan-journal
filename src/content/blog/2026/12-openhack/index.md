---
title: "OpenHack v2.1.1: Inside the Open-Source 6-Stage Pentest Harness"
description: "Inside OpenHack v2.1.1, the AGPL-3.0 open-source pentest harness: 6-stage Docker pipeline, Dual-Run PoC, v2.1.1 safeguards, and PentestBench results."
pubDate: 2026-12-22T16:00:00+01:00
category: "Security"
featured: false
author: "Alex Trinity"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official dark hero visual for OpenHack v2.1.1 featuring the white geometric OpenHack emblem and launch showcase artwork"
tags: ["Security", "Pentesting", "AI Agents", "Docker", "Open Source", "AppSec", "Benchmarks", "Bun"]
keywords: ["OpenHack", "openhackai OpenHack", "OpenHack v2.1.1", "open source pentest harness", "pentest-harness-4", "ph4", "PentestBench", "black-box web pentesting", "Dual-Run PoC", "X-OpenHack-Engagement", "AGPL-3.0-only", "local source code scanner", "Bun security scanner", "Docker egress proxy", "multi-tenant authorization", "IDOR testing", "GPT-6-Sol benchmark", "Ergo benchmark", "ARTEX vs OpenHack", "Strix vs OpenHack"]
---

# OpenHack v2.1.1: Inside the Open-Source 6-Stage Pentest Harness

AI security tools often blur the line between plausible code warnings and bugs that actually break a running app. **OpenHack** (`openhackai/OpenHack`, package `@openhack/local`, **`4,678` stars** and **`722` forks** on GitHub) takes an execution-first approach to local application security. Released on December 18, 2026, **`v2.1.1`** pairs a local **TypeScript / Bun** source-code scanner with **`pentest-harness-4` (`ph4`)**, an open-source **black-box web app pentester** running inside three isolated Docker containers — and enforces dual confirmation gates plus a mandatory `X-OpenHack-Engagement` marking header before sending a single packet.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/openhackai/OpenHack" target="_blank" rel="noopener noreferrer">OpenHack (openhackai/OpenHack)</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.1" target="_blank" rel="noopener noreferrer">v2.1.1 Release Notes</a> · <a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack now runs pentests, and it's open source</a> · <a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">Official PentestBench Benchmarks</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/src/harnesses/pentest/engine/README.md" target="_blank" rel="noopener noreferrer">Pentest Engine README (ph4)</a> — All URLs verified HTTP 200 on December 22, 2026. <strong>Authorized defensive and security testing use only.</strong></p>

---

## 1. Authorized Defensive Use Only & Licensing History

OpenHack is built strictly for **authorized security testing, defensive engineering, and vulnerability verification** against applications and infrastructure you own or have explicit written permission to test. Do not point it at third-party systems without documented scope and consent.

Its licensing history is worth checking carefully before embedding or redistributing it:

| Release Era | Date | License | Key Change |
| :--- | :--- | :--- | :--- |
| `v0.1.0b1` / `v0.1.0` | June 3, 2026 | AGPL-3.0 | Initial Python package (`pipx install openhack`) with multi-agent source scanning and TUI |
| `v0.1.1` – `v0.2.4` | June 11 – Aug 21, 2026 | MIT | Switched temporarily to MIT; Python CLI/TUI iterations |
| `v2.0.0` | Nov 23, 2026 | MIT | Re-architected into a local **Bun** standalone executable + React browser dashboard (`127.0.0.1:6969`) |
| **`v2.1.0` / `v2.1.1`** | **Dec 18, 2026** | **AGPL-3.0-only** | Added open-source `ph4` pentest engine, in-app updater, double consent confirmation, and engagement header marking |

As noted in the repository's [LICENSE](https://github.com/openhackai/OpenHack/blob/main/LICENSE), **`v2.0.0` and earlier MIT-tagged revisions retain MIT**, while commits from the license-change onward — including `v2.1.x` — are **`AGPL-3.0-only`**. If you modify OpenHack and offer it over a network, AGPL-3.0-only requires disclosing your modified source code under the same license.

---

## 2. Dual Modes: Local Source Scanner + Containerized Pentester

OpenHack bundles both static and dynamic security workflows inside one local standalone binary powered by **Bun `1.4.5`** and a **React `19.3.1`** (`Vite 8.3.4`, `TypeScript 7.0.2`, `@xyflow/react`) dashboard served locally on `http://127.0.0.1:6969`. No separate Bun, Node.js, or Python runtime is needed to launch the app itself; **Docker** is only required when running black-box pentests.

| Mode | Engine / Stack | Target Input | Execution Model | How Findings Are Validated |
| :--- | :--- | :--- | :--- | :--- |
| **Source-Code Scanner** | TypeScript (`src/harnesses/code-scanning/`) on Bun `1.4.5` | Local repository directory | Reads files statically; **never executes** target code | Multi-step code analysis + generated PoC script with placeholders (not auto-run) |
| **Black-Box Pentester** | `pentest-harness-4` (`ph4`, Python `>=3.11`, `openai>=2.0.0,<3`) | Live running web app URL | **3 Docker containers**: engine, isolated agent sandbox, egress proxy | Independent replay + harness-executed **Dual-Run PoC** (attack + `control`) |

All local state stays inside `~/.openhack` (overridable via `OPENHACK_HOME` or `--home`), including `credentials.json` (plaintext API keys with owner-only file permissions, never returned by the dashboard API), `projects/`, `pentests/`, and the extracted `pentest/` engine directory. Telemetry sends only one anonymous event on install and one on update (version, OS, CPU arch, random install ID — no code, targets, findings, or model names) and can be disabled with `openhack config set telemetry off`, `OPENHACK_TELEMETRY=0`, or `DO_NOT_TRACK=1`.

### Dashboard & Route Visualization

When running a black-box pentest, the dashboard visualizes discovered routes, HTTP methods, and linked findings as an interactive attack-surface graph powered by `@xyflow/react`, alongside a unified Findings inbox with a **Validated** filter and **Copy for agent** export button for handing reproduced bugs directly to a coding agent.

<figure class="mfig"><img src="/images/openhack/official-pentest-graph.avif" alt="Official OpenHack v2.1 dashboard screenshot showing the discovered route and finding attack-surface graph" width="1440" height="633" loading="eager" /><figcaption>FIG 01 // Official OpenHack <code>v2.1</code> dashboard view showing the live route graph linking discovered endpoints to reproduced findings. Source: <a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack launch blog</a>.</figcaption></figure>

<figure class="mfig"><img src="/images/openhack/official-pentest-finding.avif" alt="Official OpenHack v2.1 screenshot of a validated finding detail page showing reproduction evidence, PoC output, and Copy for agent controls" width="1440" height="810" loading="lazy" /><figcaption>FIG 02 // Official finding detail view with reproduction steps, proof-of-concept evidence, severity metadata, and one-click <em>Copy for agent</em> export. Source: <a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack launch blog</a>.</figcaption></figure>

---

## 3. The 6-Stage Pentest Pipeline (`ph4`)

Added in `v2.1.0`, `pentest-harness-4` (`ph4`) wraps an LLM agent inside a strict six-stage pipeline designed to eliminate speculative findings. It is copied from `openhackai/pentest-harness` with the hosted Cloudflare service and benchmark scripts removed.

<figure class="mfig"><img src="/images/openhack/fig01-six-stage-pipeline.svg" alt="Monochrome editorial diagram of OpenHack's 6-stage pentest pipeline: Sandbox, Testing, Review, Independent Replay, Dual-Run PoC, and Report" width="600" height="1176" loading="lazy" /><figcaption>FIG 03 // The six-stage <code>ph4</code> pentest harness: isolated network execution, stateless review, fresh-agent replay, and deterministic Dual-Run PoC gating before any issue enters the main report.</figcaption></figure>

1. **Sandbox:** Launches three containers on an isolated Docker network: the **engine**, an unprivileged **agent sandbox** (read-only filesystem, zero Linux capabilities, no host mounts, equipped with a browser, `curl`, Python, `ffuf`, and `sqlmap`), and an **egress proxy** that serves as the only network exit, enforcing host allowlists and request pacing.
2. **Testing:** A single model equipped with one shell tool explores and attacks the target until the time or spend limit triggers. Crucially, `ph4` includes a **fixed multi-tenant authorization pass** that tests every object-ID route and HTTP method using two separate tenant accounts plus unauthenticated requests to surface cross-tenant **IDOR** flaws.
3. **Review:** A second, tool-free model call with **zero testing memory** inspects the raw candidate list, merges duplicates, and discards claims lacking concrete evidence.
4. **Independent Replay:** A fresh agent attempts to reproduce each surviving finding strictly from the written steps, returning `confirmed`, `not reproduced`, or `inconclusive` alongside severity, **CWE**, and remediation guidance.
5. **Dual-Run PoC:** A fresh agent writes one self-contained exploit script. **The harness — not a model — runs it twice:** the normal attack run must print `POC-CONFIRMED`, and the **`control` run** must send the nearest legitimate request, apply the same assertion, and **fail**. Only findings that pass both checks enter the primary findings list.
6. **Report:** Emits structured artifacts per run: `report.md`, `report.json`, `transcript.jsonl`, `proxy-log.jsonl`, `engagement.public.json` (credentials stripped), and `events.jsonl`.

### `v2.1.1` Safety Safeguards

On the same day `v2.1.0` shipped, OpenHack followed up with **`v2.1.1`** adding two explicit operational guardrails:

- **Double consent confirmation:** New Pentest and settings screens state authorized-use rules in red. Clicking **Launch**, **Run**, **Run again**, **Retry**, or **Resume** opens a dialog naming the exact targets with an **unchecked-by-default** confirmation box every single time.
- **Mandatory traffic marking (`X-OpenHack-Engagement: <engagement_id>`):** The egress proxy sets or replaces the header on plain HTTP traffic, and in-sandbox tools (`curl`, Python, `ffuf`, `sqlmap`, browser) send it over HTTPS. If header marking cannot be configured, the run **aborts before transmitting any traffic**. Per the `v2.1.1` release notes, a live test against an owned target verified **`202 / 202` requests** carried the header (alongside 281 automated tests and 225 engine tests passing).

---

## 4. Supported AI Providers & CLI Workflow

OpenHack lets you bring your own API keys or OpenAI-compatible servers, though provider support differs slightly between static scanning and dynamic pentesting:

| Provider | Source Scans | Pentests (`ph4`) | Technical Notes |
| :--- | :--- | :--- | :--- |
| **OpenAI API** | Yes | Yes | Uses `store: false`; replay/PoC stages rely on Responses API `previous_response_id` |
| **Anthropic API** | Yes | **No** | Supported for source scanning via API key |
| **Morph** | Yes | Yes | Publishes model pricing used for spend limits |
| **Hosted OpenAI-Compatible** | Yes | Yes | OpenRouter, Together AI, Fireworks AI, Groq, DeepSeek, Mistral AI, xAI, Cerebras |
| **Custom OpenAI-Compatible** | Yes | Yes | LiteLLM, vLLM, Ollama, LM Studio, Azure OpenAI (Chat Completions or Responses API) |
| **Codex CLI Login** | Yes | **Not yet** | Runs in isolated temp dir with native exec tools disabled |
| **Claude Code CLI Login** | Yes | **Not yet** | Runs in isolated temp dir with native exec tools disabled |

Source scans can run headless in **CI** with deterministic exit codes (`0` complete, `1` failed/partial/invalid input, `2` open validated finding meets `--fail-on`, `130` cancelled). Black-box pentests are currently launched and monitored through the **dashboard** rather than CLI subcommands.

```bash
# Launch the local dashboard on http://127.0.0.1:6969
openhack

# Run a headless CI source scan that fails on High+ validated findings
openhack scan ./my-app --workers 4 --fail-on high --json

# Check Docker readiness, providers, and updates
openhack docker status && openhack providers && openhack update check
```

Optional receive-only email verification (`OPENHACK_ACCOUNT=1`, off by default) provisions temporary `inbox.openhack.com` addresses (7-day retention) when signed in with an OpenHack account so signup and password-reset flows can be tested end to end.

---

## 5. Official PentestBench Benchmarks (`openhack.com/benchmarks`)

Updated on December 18, 2026, OpenHack published **black-box** benchmark comparisons against **ARTEX** and **Strix** across **PentestBench** — a suite of **17 modern web applications** spanning Next.js, Express, Fastify, SvelteKit, Django, Flask, FastAPI, Ruby on Rails, Laravel, Spring Boot, and Gin with **761 planted known vulnerabilities**.

<figure class="mfig"><img src="/images/openhack/fig02-pentestbench-scores.svg" alt="Static monochrome bar chart comparing PentestBench black-box scores for OpenHack, ARTEX, and Strix on GPT-6-Sol and Ergo" width="600" height="782" loading="lazy" /><figcaption>FIG 04 // Official black-box PentestBench detection rates across 17 web apps (761 planted vulnerabilities). Every scored vulnerability had to be demonstrated working against the running app. Source: <a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">openhack.com/benchmarks</a>.</figcaption></figure>

### Aggregate Summary (Black-Box, 761 Known Vulnerabilities)

| Model | OpenHack | ARTEX | Strix |
| :--- | :--- | :--- | :--- |
| **GPT-6-Sol** | **27.7%** (`211 / 761`) | `17.3%` (`132 / 761`) | `17.2%` (`131 / 761`) |
| **Ergo** | **33.1%** (`252 / 761`) | `22.7%` (`172.7 / 761`) | `17.3%` (`131.4 / 761`) |

### Per-App Breakdown & Methodology Disclosure

**Exact methodology disclosure:** Every tool received only the target URL (**black-box**). **One AI judge** scored all tools identically, and a vulnerability counted **only if the run demonstrated it working against the live application** (unverified claims earned zero credit). **Run counts differed on Ergo:** OpenHack ran each app **once** on both models; ARTEX and Strix ran once per app on GPT-6-Sol, while their **Ergo** scores reflect the **average of up to 3 runs per app**. Note that [`pentestbench.com`](https://pentestbench.com) v1 (November 16, 2026) documents **white-box** source-access benchmarks separately.

Across the 17 individual apps, OpenHack's largest leads showed up on multi-step business logic and financial/health apps — such as `vaultpay` (`18/44` vs `7/44` / `10/44` on GPT-6-Sol; `22/44` vs `13.3/44` / `11.7/44` on Ergo), `devils-advocate` (`17/34` vs `6/34` / `9/34`; `18/34` vs `9.7/34` / `7/34`), and `medivault` (`22/49` vs `14/49` / `10.7/49` on Ergo). However, OpenHack did **not** win every app: on GPT-6-Sol, ARTEX outscored it on `clinicadb` (`12/45` vs `8/45`), `datapulse` (`15/45` vs `12/45`), and `medflow` (`10/45` vs `7/45`), while Strix edged ahead on `boardsync` (`13/45` vs `12/45`). On Ergo, ARTEX slightly edged OpenHack on `artvault` (`8.3/45` vs `8/45`), and Strix tied OpenHack on `clinicadb` (`12/45`).

| App (Vulns) | GPT-6-Sol: OpenHack / ARTEX / Strix | Ergo: OpenHack / ARTEX / Strix |
| :--- | :--- | :--- |
| `artvault` (45) | 7 / 4 / 7 | 8 / 8.3 / 6.7 |
| `boardsync` (45) | 12 / 8 / 13 | 14 / 6 / 6.7 |
| `budgetbee` (45) | 15 / 7 / 5 | 14 / 10.3 / 7.7 |
| `casa` (50) | 15 / 7 / 11 | 17 / 16 / 10 |
| `clinicadb` (45) | 8 / 12 / 7 | 12 / 10 / 12 |
| `datapulse` (45) | 12 / 15 / 2 | 15 / 12 / 14 |
| `devils-advocate` (34) | 17 / 6 / 9 | 18 / 9.7 / 7 |
| `edustream` (46) | 14 / 7 / 10 | 16 / 12.7 / 9.3 |
| `freightflow` (45) | 12 / 9 / 7 | 13 / 7 / 5.3 |
| `medflow` (45) | 7 / 10 / 6 | 12 / 10.3 / 4.7 |
| `medivault` (49) | 15 / 10 / 15 | 22 / 14 / 10.7 |
| `proplist` (43) | 14 / 7 / 9 | 12 / 8.7 / 9.7 |
| `rentease` (44) | 13 / 6 / 6 | 14 / 9.7 / 7 |
| `shipdash` (45) | 11 / 5 / 5 | 14 / 10 / 2.3 |
| `teamforge` (46) | 12 / 8 / 9 | 15 / 8 / 3.3 |
| `trailguard` (45) | 9 / 4 / 0 | 14 / 6.7 / 3.3 |
| `vaultpay` (44) | 18 / 7 / 10 | 22 / 13.3 / 11.7 |
| **Total (761)** | **211 / 132 / 131** | **252 / 172.7 / 131.4** |

---

## 6. Honest Caveats & Platform Limits

OpenHack's documentation and `v2.1.1` release notes are unusually transparent about what the tool **cannot** guarantee yet:

- **Traffic marking is not cryptographic:** `X-OpenHack-Engagement` helps target owners identify authorized requests, but hand-crafted raw HTTPS sockets or modified code could omit it. Cross-origin browser calls carrying custom headers also trigger **CORS preflight** checks — strict APIs that reject that header will block those calls.
- **Non-destructive behavior is prompt-enforced:** There is no kernel-level guarantee preventing a model from triggering destructive HTTP actions inside an authorized target; use isolated staging environments whenever possible.
- **Per-connection HTTPS rate limiting:** Because the egress proxy only sees `CONNECT` tunnels for encrypted traffic, rate limits apply **per connection** rather than per individual HTTPS request.
- **No Codex or Claude Code subscription pentesting yet:** Both CLI logins work for static source scans only; dynamic pentests require supported API keys or OpenAI-compatible endpoints.
- **Spend limits require published pricing:** Cost caps only enforce when model pricing is known (such as Morph or OpenAI `prices.json`); otherwise only the **time limit** stops a run.
- **Source scans send excerpts to remote models:** Local scanning is not strictly offline unless you point OpenHack at a local OpenAI-compatible server (`Ollama`, `vLLM`, or `LM Studio`).
- **Platform & release-check limits:** **Windows** builds are deferred until publisher code signing is ready. Linux binaries require **glibc** (**Alpine / musl** is unsupported). macOS builds are Developer ID signed and Apple notarized, though the `v2.1.1` release notes candidly state that Intel Mac and Linux ARM64 builds were not manually executed and two Apple Silicon CI jobs did not run.
- **Self-reported benchmarks:** The PentestBench black-box figures above are measured by OpenHack itself with a single AI judge and a single run for OpenHack — independent third-party replication will matter as the ecosystem matures.

---

## 7. Glossary

| Term | Definition |
| :--- | :--- |
| **AGPL-3.0** | GNU Affero General Public License v3.0 (`AGPL-3.0-only` from post-`v2.0.0` commits onward); strong copyleft requiring source release for modified versions distributed or served over a network. |
| **AI Judge** | An automated LLM evaluator that grades benchmark outputs identically across competing tools using strict evidence rules. |
| **Black-box Pentesting** | Dynamic security testing against a live running application given only its URL, with no access to source code. |
| **CORS Preflight** | An automatic browser `OPTIONS` request sent before cross-origin calls that attach custom headers such as `X-OpenHack-Engagement`. |
| **Dual-Run PoC** | OpenHack's deterministic verification gate where the harness executes a PoC script twice: the attack run must print `POC-CONFIRMED`, and the legitimate `control` run must fail the same check. |
| **Egress Proxy** | The sole outbound network gateway inside the Docker sandbox network; enforces host allowlists, request pacing, and HTTP header marking. |
| **glibc** | The GNU C standard library used by mainstream Linux distributions (Ubuntu, Debian, Fedora). OpenHack's standalone Linux binaries require glibc. |
| **HTTP / HTTPS** | Hypertext Transfer Protocol and its TLS-encrypted counterpart. OpenHack's egress proxy injects `X-OpenHack-Engagement` directly on plain HTTP, whereas sandbox tools send it over HTTPS (so the proxy only sees `CONNECT` tunnels for encrypted traffic). |
| **IDOR** | Insecure Direct Object Reference — an authorization flaw where changing an object identifier in a request accesses another user's or tenant's data. |
| **Multi-tenant Authz** | Authorization testing across separate customer/tenant accounts (`ph4` probes every object-ID route and HTTP method cross-account and unauthenticated). |
| **musl** | A lightweight C standard library used by distributions like Alpine Linux; currently unsupported by OpenHack standalone Linux builds. |
| **`ph4`** | Short for `pentest-harness-4`, OpenHack's Python `>=3.11` black-box pentest engine introduced in `v2.1.0`. |
| **PoC** | Proof of Concept — minimal runnable script or request sequence demonstrating that a security vulnerability is genuinely exploitable. |

---

## 8. Bottom Line

OpenHack `v2.1.1` stands out not because it uses magic prompts, but because it borrows disciplined systems engineering from traditional AppSec: an isolated three-container Docker topology, a fixed multi-tenant authorization pass, a stateless reviewer, and a deterministic **Dual-Run PoC** harness that refuses to promote claims without a failing `control` baseline. If you want an open-source, self-hosted security tool for **authorized testing against your own staging apps**, OpenHack is one of the most thoughtfully architected harnesses available — just go in clear-eyed about its `AGPL-3.0-only` license, glibc-only Linux builds, prompt-enforced safety boundaries, and non-cryptographic traffic header.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; LINKS</span> <a href="https://github.com/openhackai/OpenHack" target="_blank" rel="noopener noreferrer">openhackai/OpenHack (GitHub)</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.1" target="_blank" rel="noopener noreferrer">Release v2.1.1</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.0" target="_blank" rel="noopener noreferrer">Release v2.1.0</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/src/harnesses/pentest/engine/README.md" target="_blank" rel="noopener noreferrer">Pentest Engine README (ph4)</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">LICENSE (AGPL-3.0-only)</a> · <a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack Launch Blog Post</a> · <a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">PentestBench Black-Box Benchmarks</a> · <a href="https://openhack.com/docs/platform" target="_blank" rel="noopener noreferrer">OpenHack Docs</a> · <a href="https://pentestbench.com" target="_blank" rel="noopener noreferrer">PentestBench.com</a> · <a href="https://install.openhack.com" target="_blank" rel="noopener noreferrer">install.openhack.com</a></p>
