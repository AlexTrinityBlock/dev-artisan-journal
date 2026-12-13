---
title: "From a 450-Line Skill to a 128-Repo Vulnerability Harness: Inside Cloudflare's security-audit-skill"
description: "How Cloudflare's open-source security-audit-skill (unit review, six-phase audit, diff gate) evolved into a two-stage VDH + VVS vulnerability harness that triages 20,799 candidates down to 7,245 verified bugs across 145 repositories."
pubDate: 2026-12-11T06:28:08+01:00
category: "Security Engineering"
tags: ["cloudflare", "security-audit", "agent-skills", "vulnerability-harness", "ai-agents", "appsec"]
keywords: ["Cloudflare security-audit-skill", "Agent Skills", "Vulnerability Harness", "VDH VVS Pipeline", "Automated AppSec", "AI Security", "DevSecOps", "Agentic AI", "Security Architect", "Staff Security Engineer"]
featured: false
author: "Alex Trinity"
readTime: "13 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover with Cloudflare logo and vulnerability harness isometric illustration"
---

Ask a coding agent to "audit this repository for security vulnerabilities" and the failure mode is almost always the same. The model latches onto a single hypothesis early, burns through its context window reading tangential files, loses half of its intermediate reasoning to context compaction, and returns a confident list of unverified—or outright hallucinated—findings. Worse, if you run the same prompt twice, you get two different lists with no coverage guarantee and no proof that any reported bug is actually exploitable.

In June 2026, Cloudflare's security engineering team published their answer to that problem: an open-source Agent Skill, `cloudflare/security-audit-skill`, paired with an engineering deep-dive detailing how that single-session skill evolved into a fleet-wide automated vulnerability harness capable of auditing 128 repositories in six weeks and triaging **20,799 raw candidates down to 7,245 verified bugs** across 145 repositories.

<p class="mfig-source-note">Primary sources: <a href="https://github.com/cloudflare/security-audit-skill">cloudflare/security-audit-skill</a> · <a href="https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/SKILL.md">skills/security-audit/SKILL.md</a> · <a href="https://blog.cloudflare.com/build-your-own-vulnerability-harness/">Build your own vulnerability harness</a></p>

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/official-cf-blog-card.avif" alt="Official Cloudflare Blog card for Build your own vulnerability harness" width="1200" height="628" loading="eager" /><figcaption>FIG 01 // Official Cloudflare Blog launch card for "Build your own vulnerability harness" (June 18, 2026, by Dan Jones, Alexandra Godoi, and Grant Bourzikas).</figcaption></figure>

What makes Cloudflare's write-up unusually valuable is that it documents both ends of the spectrum. At one end sits a ~450-line `SKILL.md` you can drop into any coding agent today with zero external dependencies beyond Node.js and `git`. At the other end sits a production, two-stage adversarial pipeline—the **Vulnerability Discovery Harness (VDH)** and **Vulnerability Verification System (VVS)**—built after the single-session skill hit three hard scaling walls.

---

## Inside `cloudflare/security-audit-skill`: Four Modes, Zero Magic

At the core of `cloudflare/security-audit-skill` is a simple premise: **LLMs are great at local reasoning and terrible at self-directed coverage.** Rather than letting an agent improvise an audit from scratch, `SKILL.md` constrains the agent to four explicit operating modes, backed by deterministic Node.js (`>=18`) helper scripts and a `git`-based evidence trail.

### The Four Operating Modes

| Mode | Trigger / Scope | Execution Model | Primary Output |
| :--- | :--- | :--- | :--- |
| **Guidance mode** *(default)* | Ad-hoc security questions or targeted file checks | Single-agent lookup using 11 attack-class docs | Inline security guidance and targeted review |
| **Full audit — Unit Review** *(default full audit)* | Whole-repo static audit without running code | Partitions repo into ~12-file / 96 KB units; parallel read-only subagents | Merged findings + cross-unit dataflow analysis |
| **Full audit — Six-Phase Audit** | Deep audit requiring PoC verification | Recon -> Threat Model -> Hunt -> Validate -> Gapfill -> Report | Verified findings with executable PoCs + coverage ledger |
| **Diff review mode** | Single-change / CI pull request gate | Reads `THREAT-MODEL.md` from `base` ref, evaluates diff against invariants | Pass/block verdict + diff-scoped findings |
| **Threat model draft** | Repos lacking a `THREAT-MODEL.md` | Structured architecture & trust-boundary synthesis | Capped at **250 lines**; unverified claims marked `(assumed)` |

Two design details stand out immediately:

1. **Unit Review vs. Six-Phase Audit:** Most teams assume an AI security audit means either "read everything" or "run fuzzers." Cloudflare separates them cleanly. **Unit Review** is the static, read-only default: `plan-units.cjs` slices the repository into bounded work units (~12 files or ~96 KB per unit) so subagents never drown in context. **Six-Phase Audit** is the heavy artillery—it spins up isolated sandboxes, requires an explicit **coverage ledger** (`validate-coverage-ledger.cjs`), and demands working proof-of-concept (PoC) exploits against untouched code.
2. **Tamper-resistant Diff Review (`base` ref):** In CI, `gate.cjs` intentionally reads `THREAT-MODEL.md` from the `base` branch rather than the PR head. If an attacker—or an over-eager developer—opens a PR that modifies `THREAT-MODEL.md` to declare a sensitive endpoint "low-risk" or "internal-only," the diff gate still evaluates the PR against the untouched baseline threat model.

### Deterministic Tooling and Offline Guardrails

Unlike agent frameworks that wrap every step in another LLM call, `security-audit-skill` offloads partitioning, merging, schema validation, and gating to **zero-dependency Node.js scripts**:

- `advise.cjs`: Selects relevant attack-class playbooks from **11 bundled attack-class documents** (covering injection, auth/session flaws, SSRF, deserialization, race conditions, crypto misuse, memory safety, and more).
- `plan-units.cjs` & `merge-units.cjs`: Deterministically shards the codebase into bounded units and reconciles per-unit JSON findings without duplicate bloat.
- `cross-unit.cjs`: Reconstructs cross-boundary flows (e.g., an HTTP handler in Unit A calling a storage helper in Unit D) that single-unit reviewers would miss.
- `gate.cjs`: Enforces CI policy thresholds on diff reviews.
- `validate-findings.cjs` & `validate-coverage-ledger.cjs`: Rejects malformed findings, missing file/line anchors, or incomplete coverage claims before a report is ever emitted.

To prevent PoC reproduction or build steps from exfiltrating secrets or pulling live dependencies during an audit, the skill enforces **offline environment variables** inside execution sandboxes:

```bash
GOPROXY=off \
npm_config_offline=true \
CARGO_NET_OFFLINE=true \
PIP_NO_INDEX=1
```

And to keep parallel subagents from stepping on each other's outputs—or silently editing the target repository—every worker is **write-isolated** to `agents/<id>/scratch/`. Nothing enters the final report until it passes deterministic validation and explicit promotion.

### Repeated-Run Economics

Cloudflare is candid about what this costs in time and tokens. A medium-sized **Unit Review** typically runs **$17–$51** and completes in **1 to 2.6 hours**. A full **Six-Phase Audit** on a substantial service can fan out across **120–150 subagents** and take **6 to 9 hours** to complete.

That cost profile works well when a security engineer is auditing a high-value service once a quarter. It breaks down completely when you point it at an entire engineering organization.

---

## Hitting the Three Walls: Scaling to 128 Repositories

When Cloudflare scaled the methodology from single-repo interactive audits to a **6-week fleet sweep across 128 repositories** (spanning Rust, Go, C, Lua, TypeScript, and Python), the skill hit three structural walls.

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/fig01-skill-to-harness-bridge.svg" alt="Diagram showing how cloudflare/security-audit-skill scales across three walls into a fleet-wide vulnerability harness" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Scaling from a single-session coding-agent skill (4 operating modes, zero-dependency Node.js validators) past context, persistence, and cross-repo walls into a 128-repo fleet scanner.</figcaption></figure>

### Wall 1: Context Exhaustion

Even with 96 KB units, long-running multi-phase agents eventually accumulate tool outputs, compiler errors, and partial hypotheses until context compaction kicks in. Once compaction summarizes away an exact line number or a subtle precondition, validation accuracy collapses.

**The fix:** Stop treating the LLM session as a stateful workspace. Externalize all state—unit queues, threat models, candidate findings, coverage ledgers—into disk-backed artifacts, treat each LLM invocation as **stateless compute**, and enforce a hard ceiling keeping context usage **below 25%** of the model's window.

### Wall 2: Persistence & Silent API Failures

Running hundreds of agents over multi-hour windows means crashes, OOM kills, and network hiccups are guaranteed. Worse, Cloudflare discovered a classic distributed-systems trap in LLM APIs: **rate-limit and capacity errors embedded inside `200 OK` streaming responses**. A naive HTTP client sees `200`, marks the stage complete with empty output, and silently drops an entire repository unit.

**The fix:** Back the orchestrator with **SQLite** keyed by `(run_id, repo, stage)` for idempotent resumability, and parse streaming payloads explicitly to classify embedded rate-limit errors so stages retry with backoff instead of recording false completions.

### Wall 3: Cross-Repo Reasoning

A vulnerability in Service A often depends on how Library B parses headers or how Service C validates a shared token. Single-repo unit slicing cannot see across repository boundaries.

**The fix:** Build a **unified symbol index and dependency graph** across the target fleet so discovery agents can query callers, type definitions, and trust boundaries outside the current repository checkout.

---

## Two-Stage Adversarial Architecture: VDH + VVS

Breaking through those three walls produced Cloudflare's two-stage architecture: **VDH (Vulnerability Discovery Harness)** powered by **Model A**, paired with **VVS (Vulnerability Verification System)** powered by **Model B**.

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/fig02-vdh-vvs-loop.svg" alt="Two-stage VDH and VVS architecture using two different models for adversarial cross-checking" width="960" height="500" loading="lazy" /><figcaption>FIG 03 // Cloudflare's two-stage architecture: Stage 1 (VDH, Model A) runs an 8-stage discovery loop; Stage 2 (VVS, Model B) independently deduplicates, judges production reachability via MCP, and opens human-reviewed fix PRs.</figcaption></figure>

Using **two different models** across the two stages is deliberate. When the same model family both discovers and verifies a bug, it tends to share blind spots—accepting its own plausible-sounding exploit rationale. Splitting discovery (Model A) from verification and fixing (Model B) turns the second stage into an **adversarial cross-check**.

### Stage 1: VDH (8-Stage Discovery Loop, Model A)

VDH executes an eight-stage pipeline for every repository:

1. **Recon (3 parallel tracks + dynamic threat modeling):** Three parallel recon agents map entry points, auth boundaries, and data sinks while synthesizing a dynamic threat model. Adding structured Recon had a dramatic measurable effect: **validation rejection rates dropped from 40% to 11%**, and **high-integrity findings jumped from 35% to 58%**.
2. **Hunt (sandboxed exploration):** Hunting agents run inside `unshare` namespaces (using `--security-opt seccomp=unconfined` / `apparmor=unconfined` inside Docker so `unshare` can create isolated user/network namespaces for PoCs). Rather than relying on monolithic long runs, Cloudflare uses **~9% micro-forks**—short, cheap speculative branches to test hypotheses without polluting the main trace.
   - One surprising telemetry finding from Hunt: when given both static pattern tools and a structured **Wishlist** (a scratchpad where agents record "I wish I knew whether X is sanitized before Y"), agents wrote to the **Wishlist 25,472 times** while invoking **Semgrep 0 times**. Agents preferred reasoning over code paths and requesting targeted follow-up checks rather than running generic regex/AST rules.
3. **Validate (deterministic schema + isolated Validator):** First, deterministic scripts check JSON structure, file paths, and severity fields. Next, an **isolated adversarial Validator** agent receives the candidate and must reproduce a **mandatory PoC against untouched code**, verified via `git diff` so the validator cannot quietly patch the target to make a fake exploit pass.
4. **Gapfill, Dedup, Trace, and Feedback (continuous loop):** VDH monitors run telemetry for **"shallow" runs**—agents that finish suspiciously fast with 0 findings—and automatically requeues them with adjusted prompts or deeper unit splits.
5. **Report (deterministic assembly):** Once coverage thresholds are met, a deterministic script compiles the verified VDH output.

### Stage 2: VVS (3-Stage Verification & Fix Loop, Model B)

Finding a bug in isolated source code does not mean it is exploitable in production—the endpoint might be behind Cloudflare Access, disabled by a feature flag, or unreachable in deployment configs. That is VVS's job, running on **Model B**:

1. **Inverted-Index Deduplication:** Running an LLM pairwise across **13,841** incoming findings would require $O(N^2)$ comparisons—astronomically expensive and slow. VVS builds a lightweight **inverted index** over file paths, symbol names, and vulnerability signatures first, clustering near-duplicates before Model B ever sees them.
2. **MCP Judgment (Production Reachability):** Model B connects via **Model Context Protocol (MCP)** to internal engineering context—**wiki pages, Jira tickets, git history, deployment manifests, and runtime configs**—to answer a harder question than "does this bug exist?": *is it reachable, already tracked, or mitigated in production?*
3. **Fixer (`fail -> pass` + Human-in-the-Loop):** For confirmed, unmitigated bugs, VVS generates a patch, runs the reproduction test to verify a strict **`fail -> pass`** transition on the regression suite, and opens a pull request. Crucially, **no PR is ever auto-merged**: a human engineer remains the mandatory merge gate.

---

## The Production Funnel & "North Star" 30k-LOC Benchmark

Across 145 repositories, Cloudflare published the full lifetime funnel showing how aggressive filtering separates signal from noise:

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/official-cf-sankey-funnel.avif" alt="Official Cloudflare Sankey funnel diagram showing 20,799 raw candidates filtered down to 7,245 bugs sent to teams" width="1400" height="1001" loading="lazy" /><figcaption>FIG 04 // Official Cloudflare lifetime filtering funnel: 20,799 VDH raw candidates -> 12,057 validated -> 13,841 total in VVS -> 7,245 sent to teams (41 Critical, 777 High, 6,427 Medium/Low). Source: Cloudflare Blog.</figcaption></figure>

The numbers tell a clear story about why verification matters as much as discovery:

| Funnel Stage | Count | What Happens Here |
| :--- | :--- | :--- |
| **VDH Raw Candidates** | **20,799** | Initial hypotheses generated by Model A across Hunt & Gapfill |
| **VDH Validated** | **12,057** | Survived deterministic schema checks + isolated PoC reproduction |
| **VVS Total Input** | **13,841** | Validated VDH findings combined with additional pipeline inputs |
| **Sent to Engineering Teams** | **7,245** | Survived Model B deduplication & MCP production-reachability judgment |
| **Breakdown by Severity** | **41 Critical · 777 High · 6,427 Medium/Low** | Actionable, non-duplicate bugs routed to owners with fix PRs or PoCs |

Notice the attrition: **nearly two-thirds** of raw discovery candidates (20,799 -> 7,245) are eliminated before an engineer ever receives a notification. Without VDH's PoC validator and VVS's MCP reachability filter, teams would have been buried under ~13,500 false positives, duplicates, and unreachable edge cases.

### The "North Star" 30k-LOC Benchmark

To ground these fleet numbers in a concrete developer workflow, Cloudflare also shared their **"North Star" benchmark** on a representative **30,000-LOC repository**:

- **Discovery:** ~100 initial candidates generated in **3–4 hours**.
- **Validation & Deduplication:** Narrowed down to **80 distinct, verified bugs** in **3 hours**.
- **Patching:** ~**5 minutes per fix**, bringing end-to-end automated runtime to **~14 hours total**.
- **Human Triage Pace:** Engineering teams typically resolve the **~10 Critical/High** bugs within **5 days**, and work through the remaining **~70 latent** Medium/Low findings over **15–20 days**.

---

## Practical Takeaways for Teams Building Their Own Harness

You do not need 145 repositories to apply the lessons from `cloudflare/security-audit-skill` and VDH/VVS. If you are building or adopting an AI security audit workflow today, five principles transfer directly:

1. **Start with bounded units and deterministic scripts, not bigger prompts.** Slicing repos into ~12-file / 96 KB units and validating outputs with plain Node.js/Python scripts eliminates far more hallucination than prompt-tweaking ever will.
2. **Keep LLM context below 25% and externalize state.** Treat the model as stateless compute backed by SQLite or structured disk artifacts, and explicitly inspect `200 OK` streams for embedded rate-limit errors.
3. **Never let a PR grade its own threat model.** In CI diff gates, always read `THREAT-MODEL.md` from the `base` ref so changes cannot silently relax security invariants.
4. **Mandate PoC reproduction against untouched code.** Enforce `git diff` checks and offline environment variables (`GOPROXY=off`, `npm_config_offline=true`, `CARGO_NET_OFFLINE=true`, `PIP_NO_INDEX=1`) inside isolated sandboxes.
5. **Separate discovery from verification—ideally across model families.** Pairing a discovery harness with an independent MCP-aware verifier (and keeping humans on the PR merge gate) is what turns raw LLM output from noisy alert fatigue into **7,245** bugs teams actually fix.

<p class="mfig-source-note">Primary sources &amp; repositories: <a href="https://github.com/cloudflare/security-audit-skill">cloudflare/security-audit-skill</a> · <a href="https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/SKILL.md">skills/security-audit/SKILL.md</a> · <a href="https://blog.cloudflare.com/build-your-own-vulnerability-harness/">Build your own vulnerability harness</a></p>
