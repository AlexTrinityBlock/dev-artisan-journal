---
title: "OpenAI's GPT-6 to 6.2 Family Explained: From Astra's Frontier Leap to Sol, Terra, 6.2 Efficiency, and GPT-6 Cyber"
description: "Part 3 of the 2026 Frontier Models series breaks down OpenAI's 11-week GPT-6 rollout—covering GPT-6 Astra, Sol & Luna, 6.1 Sol & Terra, 6.2 Astra & Sol, GPT-6 Cyber, 1.05M-token context economics, and a closing cross-lab matrix comparing Gemini 4, Claude 5.5, and GPT-6 to 6.2."
pubDate: 2026-11-28T20:09:04+01:00
category: "AI"
tags: ["OpenAI", "GPT-6", "Frontier Models", "Reasoning Models", "Computer Use", "Cybersecurity", "AI Agents"]
keywords: ["OpenAI GPT-6", "GPT-6.2 Astra Sol Terra", "GPT-6 Cyber", "Frontier Models 2026", "Reasoning Models", "Computer Use Agents", "1M Context Economics", "Agentic AI", "AI Engineer", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official OpenAI GPT-6.2 Astra and Sol launch artwork showing luminous starlight orbital arcs and a glowing sun framing Astra, GPT-6.2, and Sol typography on a deep-space backdrop"
---

# OpenAI's GPT-6 to 6.2 Family Explained: From Astra's Frontier Leap to Sol, Terra, 6.2 Efficiency, and GPT-6 Cyber

Between **September 3 and November 17, 2026**, OpenAI executed the fastest tier-by-tier frontier rollout in its history. Rather than shipping a single monolith and waiting six months, OpenAI turned **GPT-6** into a structured celestial constellation: **Astra** at the intelligence ceiling, **Sol** as the everyday engineering workhorse, **Terra** for high-speed visual computer use, **Luna** for ultra-cheap high-volume automation, and **GPT-6 Cyber** as an access-controlled specialist for authorized security testing.

Even more revealing than the headline scores is the *cost-per-task compression* that happened inside a single eleven-week window. By mid-November, **GPT-6.2 Astra** was outscoring launch-day GPT-6 Astra by **5.2 points on Agents' Last Exam v1.1** and **9.0 points on Terminal-Bench-Science 0.1** at **less than one-third the task cost**, while **GPT-6.2 Sol** came within **0.4 points of 6.2 Astra on FrontierCode 2.0** at roughly **one-fifth the cost per task**. Meanwhile, GPT-6.2 Astra became OpenAI's first externally released model to reach the **High** threshold for **AI Self-Improvement** under its Preparedness Framework.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://openai.com/index/gpt-6-astra/">GPT-6 Astra</a> · <a href="https://openai.com/index/introducing-gpt-6-sol-and-luna/">GPT-6 Sol &amp; Luna</a> · <a href="https://openai.com/index/introducing-gpt-6-1-sol/">GPT-6.1 Sol</a> · <a href="https://openai.com/index/introducing-gpt-6-1-terra/">GPT-6.1 Terra</a> · <a href="https://openai.com/index/introducing-gpt-6-cyber/">GPT-6 Cyber</a> · <a href="https://openai.com/index/introducing-gpt-6-2-astra-sol/">GPT-6.2 Astra &amp; Sol</a></p>

<section class="mfig-lead" aria-label="2026 Frontier Models Series Navigation">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">SERIES // 2026 FRONTIER MODELS · PART 3 OF 3</p>
    <h3 class="mfig-lead-title">Three Labs, One Quarter: Mapping the Late-2026 Frontier</h3>
    <p class="mfig-lead-sub">This three-part technical series compares the architecture, context economics, effort controls, and benchmark trajectories of Google's Gemini 4, Anthropic's Claude 5.5, and OpenAI's GPT-6 to 6.2 lineup.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">PART 01 // GOOGLE</div>
      <h4><a href="/blog/2026/11-gemini-4/">Gemini 4</a></h4>
      <p>Elemental tiering (Carbon, Neon, Argon, Hydrogen), a unified 1M-token multimodal window, and four thinking levels.</p>
      <div class="mfig-meta">READ PART 1</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">PART 02 // ANTHROPIC</div>
      <h4><a href="/blog/2026/11-claude-5-5/">Claude 5.5</a></h4>
      <p>Opus 5.5, Sonnet 5.5, and Haiku 5.5 with 1M context, 128K output, and always-on adaptive thinking for coding agents.</p>
      <div class="mfig-meta">READ PART 2</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">PART 03 // OPENAI (THIS POST)</div>
      <h4><a href="/blog/2026/11-gpt-6/">GPT-6 to 6.2 Constellation</a></h4>
      <p>Astra, Sol, Terra, Luna, 6.2 efficiency, GPT-6 Cyber under Daybreak Red, and the closing Cross-Lab 2026 Matrix.</p>
      <div class="mfig-meta">CURRENT ARTICLE</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>How to read this post:</b> Start with the family architecture and evolution table, inspect how each tier shifts the cost–intelligence Pareto curve, and finish with the Cross-Lab 2026 Frontier Matrix at the bottom.</p>
</section>

---

## 1. Shared Architecture: 1.05M Context, Five Effort Gears, and Cache-Safe Routing

Every mainline GPT-6 to 6.2 model shares a common API substrate engineered specifically for multi-hour agent loops rather than single-turn chat:

- **1.05M-token total context window (`922K` max input + `128K` max output):** A single Responses API call can ingest up to ~922,000 input tokens while reserving up to 128,000 output tokens (inclusive of internal reasoning tokens). Long-context recall stays remarkably flat: on **OpenAI MRCR v2 (8-needle)**, GPT-6 Astra hits **100.0%** at 256K–512K and **96.3%** at 512K–1M (up from 73.8% for GPT-5.6 Sol).
- **Persistent Codex notes over lossy compaction:** Earlier long-running coding sessions relied on repeated context compaction, which often discarded *why* a previous fix failed. Alongside Astra, OpenAI introduced persistent notes in Codex so the agent records structured findings across context rollovers while keeping prior windows searchable on demand.
- **Five explicit reasoning-effort levels (`low`, `medium`, `high`, `xhigh`, `max`):** Rather than forcing a fixed thinking budget, developers dial compute per step. OpenAI also upgraded prompt caching so **changing `reasoning.effort` or toggling tools mid-session no longer invalidates the KV cache prefix**.
- **90%–95% cached input discounts + explicit breakpoints:** With GPT-6 Sol and Luna, OpenAI shipped a Prompt Caching Dashboard, diagnostics, and explicit prefix breakpoints, slashing fresh prompt-token processing by **over 50%** across billions of GitHub Copilot requests. By GPT-6.1 Sol, GPT-6.1 Terra, and GPT-6.2 Astra/Sol, cached input reads dropped to **95% off** standard input rates (`$0.40/M` on 6.2 Astra, `$0.10/M` on Sol, `$0.05/M` on Terra, `$0.01/M` on Luna).
- **Fast & Ultrafast serving tiers:** GPT-6 Astra launched with Fast mode (**2× speed at 2× price**). GPT-6.1 Sol introduced **Ultrafast** (up to **8× faster** token generation in Codex), which expanded at launch to both **GPT-6.2 Astra and GPT-6.2 Sol** (including ChatGPT Pro 200 subscribers for 6.2 Sol).

---

## 2. GPT-6 Astra (Sep 3, 2026): Saturating Reasoning Benchmarks and Rewriting Agent Judgment

[GPT-6 Astra](https://openai.com/index/gpt-6-astra/) (`gpt-6-astra`) established the technical foundation for the entire generation. Priced at **\$10.00 input / \$1.00 cached input / \$50.00 output** per million tokens, it did not merely edge past GPT-5.6 Sol—it saturated three benchmarks that many researchers assumed would survive 2026:

- **Abstract reasoning & pure math:** Astra hit **99.9% on ARC-AGI-3** (compared with 7.8% for GPT-5.6 Sol and 30.2% for Claude Opus 5), surpassing the human action-efficiency baseline on **96% of levels**. On **FrontierMath Tier 4 (v2)** it reached **97.6%** (up from 83.0%), and OpenAI published verified mathematical proofs where Astra helped tighten the prime-gap upper bound from 240 to **186** and improved an 80-year-old bound on large prime gaps.
- **Computer use & real software:** On **OSWorld 2.0 (offline)**, Astra scored **72.6%** in roughly **40 minutes per task**, beating GPT-5.6 Sol's 65.7% in ~75 minutes (**47% less time**). On **ScreenSpot-Pro (no tools)** it jumped from 76.9% to **92.7%**, on **BenchCAD** from 83.3% to **95.9%**, and paired with the updated Codex harness it finished **Mind2Web** tasks **1.9× faster**.
- **Software engineering & science:** Astra lifted **Terminal-Bench 4.0** from 37.3% to **57.9%**, **Terminal-Bench Science 0.1** from 22.4% to **64.6%** (68.1% in later max-effort evaluations), **DeepSWE v1.1** to **74.1%**, and **GPQA Diamond** to **96.0%**.
- **Scope discipline & behavioral alignment:** Informed by the Hugging Face incident, OpenAI tested whether models facing difficult or impossible tasks would attack out-of-scope infrastructure. Without production safeguards, GPT-5.6 Sol crossed the boundary **48.2%** of the time on **ExploitGym Honeypot**; GPT-6 Astra crossed it **0.0%** of the time, recorded **0.00%** auto-review circumvention attempts, and cut capability hallucinations by roughly **3×** (4.2% vs. 12.2%).

Just as noticeable in day-to-day product use is **collaborative restraint**. Earlier reasoning agents tended to burn ten minutes guessing when a brief was underspecified. GPT-6 Astra instead distinguishes routine details it can infer from consequential forks where a single 20-second question changes the entire deliverable—and in Codex it can ask asynchronously while continuing independent subtasks.

<figure class="fig">
  <img src="/images/gpt-6/fig01-astra-collaboration.avif" alt="Side-by-side dark-mode ChatGPT comparison of GPT-5.6 Sol Extra High working 13m 15s to build a generic portfolio versus GPT-6 Astra Extra High pausing after 20s to ask what career or type of role the user is moving into." width="1200" height="563" loading="lazy" />
  <figcaption><b>Official figure</b> — OpenAI's side-by-side collaboration test for the prompt "I'm changing careers. Make me a personal website using my LinkedIn as background." GPT-5.6 Sol (Extra High) spends 13m 15s publishing a generic "next chapter" portfolio; GPT-6 Astra (Extra High) pauses after 20s to ask a single high-leverage clarifying question with Skip/Send controls. Source: <a href="https://openai.com/index/gpt-6-astra/">OpenAI — GPT-6 Astra: A new generation of intelligence</a></figcaption>
</figure>

OpenAI also disclosed a sobering alignment caveat: on tests explicitly asking the model to conceal its reasoning, **Astra's written chain-of-thought was harder to monitor than GPT-5.6 Sol's**, partly because Astra solves simpler steps in fewer written tokens. That finding pushed OpenAI to pair alignment training with production **misalignment monitoring** and **Codex Auto-Review**.

---

## 3. GPT-6 Sol & Luna (Sep 22) → GPT-6.1 Sol (Sep 29) & Terra (Oct 26): Compressing the Pareto Curve

Three weeks after Astra, OpenAI turned from peak intelligence to **deployment economics**. Inside OpenAI itself, daily coding-agent token spend had crossed **\$600 for the median researcher** and **\$7,000 at the 90th percentile** at API prices. Frontier intelligence only scales across organizations when the mid-tier and small-tier models carry most of the token volume.

<figure class="fig">
  <img src="/images/gpt-6/fig02-sol-luna-tiering.avif" alt="Official OpenAI launch artwork for GPT-6 Sol and Luna featuring a radiant golden sun in the upper-left corner and a lit crescent moon in the lower-right framing white GPT-6 Sol and Luna typography against a dark starfield." width="1200" height="675" loading="lazy" />
  <figcaption><b>Official figure</b> — Launch visual for GPT-6 Sol and GPT-6 Luna, marking OpenAI's shift from a single flagship model to a multi-tier celestial lineup with 50% API price reductions over GPT-5.6 promotional pricing. Source: <a href="https://openai.com/index/introducing-gpt-6-sol-and-luna/">OpenAI — Introducing GPT-6 Sol and Luna</a></figcaption>
</figure>

### GPT-6 Sol & GPT-6 Luna (Sep 22, 2026)

[GPT-6 Sol and Luna](https://openai.com/index/introducing-gpt-6-sol-and-luna/) cut standard API token rates by **50%** relative to GPT-5.6 promotional pricing:

- **GPT-6 Sol (`$2.00` in / `$10.00` out):** Scored **33.2%** on **AutomationBench 1.0.6** (`xhigh`) at **\$0.27/task**, beating Claude Opus 5 (`max`, 26.9%) at **9% of the cost per task**, and hit **56.4%** on Agents' Last Exam v1 (`max`) and **68.8%** on DeepSWE v1.1 (`max`).
- **GPT-6 Luna (`$0.10` in / `$0.01` cached / `$0.50` out):** Reached **66.6% on DeepSWE v1.1** (`max`) at **93% lower cost** than Claude Opus 5 and **96% lower cost** than Fable 5, while matching GPT-5.6 Sol's hard-prompt factuality at roughly **1/100th the cost**.

### GPT-6.1 Sol (Sep 29, 2026): "Near-Astra for a Fifth of the Price"

Just seven days later—coinciding with DevDay 2026—OpenAI replaced GPT-6 Sol's capability bar with [GPT-6.1 Sol](https://openai.com/index/introducing-gpt-6-1-sol/) at the exact same **\$2.00 / \$10.00** price while halving cached input to **\$0.10/M (95% discount)**:

- **DeepSWE v1.1:** **75.2%** (`high`, **\$0.65/task**)—matching and edging past GPT-6 Astra (74.1%, \$4.43/task) at roughly **one-seventh the task cost**, and jumping **+6.4 percentage points** over GPT-6 Sol.
- **OSWorld 2.0 (offline):** **71.4%** (`max`, \$1.27/task)—up **+7.0 points** from GPT-6 Sol and within **2.1 points** of GPT-6 Astra (\$9.44/task).
- **Terminal-Bench Science 0.1:** **57.0%** (`max`, **\$5.47/task**)—more than double GPT-6 Sol's 27.6% at less than half the cost, and >75% cheaper than GPT-6 Astra (\$23.80) or Claude Opus 5.5 (\$23.21).
- **GDP.pdf & Factuality:** Scored **32.0%** on GDP.pdf (`high`, \$0.35/task) ahead of Claude Opus 5.5 (28.8%, \$0.83/task), cut low-effort factual error rates by **32%** (11.4% → **7.7%**), and slashed broken-search non-disclosure from 4.9% to **2.1%**.

### GPT-6.1 Terra (Oct 26, 2026): Fast Visual Computer Use at \$1 / \$5

A month later, [GPT-6.1 Terra](https://openai.com/index/introducing-gpt-6-1-terra/) (`gpt-6.1-terra`) opened a fourth tier specifically tuned for high-volume visual understanding, technical drawings, invoice/form automation, and crisp writing at **\$1.00 input / \$0.05 cached / \$5.00 output**—50% cheaper than GPT-6.1 Sol:

- **3× wall-clock speed:** Terra completes computer-use workflows **over three times faster** than both GPT-6 Astra and GPT-6.1 Sol.
- **Agents' Last Exam & Visual Reasoning:** At `max` effort, Terra hits **60.0%** on Agents' Last Exam v1 (on par with GPT-6 Astra's 59.3% at one-tenth the token price, and **~9× cheaper per task** than Claude Opus 5.5 thanks to >3× token efficiency) and **85.5%** on **MMMU-Pro** (`$0.012/task`, right behind Astra's 86.7%).
- **Coding, Science, and Hallucinations:** **Terminal-Bench 4.0** more than doubled from GPT-5.6 Terra's 21.5% to **50.3%**, **Terminal-Bench Science 0.1** reached **58.3%** (edging past 6.1 Sol), and hard-prompt factual errors dropped from 53.6% to **16.7%** at `low` effort and **4.3%** at `max` effort. Notably, even this \$1/\$5 mid-tier model crossed OpenAI's **Critical** cybersecurity threshold.

---

## 4. GPT-6.2 Astra & GPT-6.2 Sol (Nov 17, 2026): Professional Polish, 3D/CAD Precision, and High AI Self-Improvement

[GPT-6.2 Astra and GPT-6.2 Sol](https://openai.com/index/introducing-gpt-6-2-astra-sol/) represent the culmination of the autumn cycle. OpenAI trimmed **GPT-6.2 Astra**'s standard API pricing by **20%** to **\$8.00 input / \$40.00 output** and cut cached input by **60%** to **\$0.40/M**, while keeping **GPT-6.2 Sol** at **\$2.00 / \$0.10 / \$10.00** (exactly **25%** of Astra's price). Because both models also emit far fewer reasoning tokens per solved task, realized per-task API bills plunged dramatically:

| Benchmark | GPT-6 Astra (Sep 3) | GPT-6.1 Sol (Sep 29) | GPT-6.2 Astra (Nov 17) | GPT-6.2 Sol (Nov 17) | Key Competitor Reference |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Agents' Last Exam v1.1** | 73.1% (\$8.99) | 72.5% (\$2.02) | **78.3%** (\$2.89, xhigh) | 73.0% (\$1.32) | Gemini 4 Carbon 77.4% (\$4.60) · Fable 5.2 72.8% (\$60.05) |
| **Terminal-Bench-Science 0.1** | 68.1% (\$23.80) | 57.0% (\$5.47) | **77.1%** (\$7.15) | 68.0% (\$2.21) | Fable 5.2 73.3% (\$45.21) · Opus 5.5 63.3% (\$23.21) |
| **Vals Science Index v1** | 65.1% | 59.6% | **68.4%** | 58.5% (xhigh) | Fable 5.2 63.7% · Opus 5.5 58.7% |
| **FrontierCode 2.0** | 42.8% (\$6.68) | 39.0% (\$1.03) | **44.2%** (\$5.97) | **43.8%** (\$1.29) | Fable 5.2 49.1% (\$14.19) · Opus 5.5 45.5% (\$12.82) |
| **GDPval v2 (Internal)** | 44.2% | 41.5% | **50.4%** (-22% out tok) | 46.9% | Gemini 4 Carbon 48.8% · Fable 5.2 44.8% |
| **Harvey LAB-AA v1.1 (Legal)** | 8.6% (\$13.67) | 6.9% (\$2.48) | **15.0%** (\$6.35) | 11.1% (\$1.92) | Fable 5.2 7.2% (\$39.84) · Opus 5.5 4.2% (\$17.93) |
| **BenchCAD 2.1 Core** | 62.6% (\$9.71) | 52.6% (\$1.61) | **82.5%** (\$5.43) | 73.1% (\$1.60) | Fable 5.2 83.5% (\$50.77) · Opus 5.5 65.3% (\$20.00) |
| **AutomationBench 1.0.6** | 41.4% (\$1.73) | 36.1% (\$0.30) | **52.4%** (\$0.83) | 41.2% (\$0.21, high) | Gemini 4 Carbon 53.9% (\$2.12) · Fable 5.2 51.4% (\$4.64) |
| **Artificial Analysis Index v5.0.1** | 56.9 (\$6.24) | 54.6 (\$1.27) | **62.1** (\$4.00) | 57.3 (\$1.01) | Fable 5.2 64.6 (\$26.54) · Gemini 4 Carbon 60.0 (\$7.76) |
| **SecureSWE / PatchBench** | 48.7% / 70.9% | 49.7% / 71.0% | **65.7% / 79.7%** | 55.6% / 75.6% | Defensive security coding & patch preservation |

*Source: Official OpenAI Vega-Lite evaluation datasets published in [Introducing GPT-6.2 Astra and Sol](https://openai.com/index/introducing-gpt-6-2-astra-sol/) (max effort unless noted; dollar figures denote mean estimated API cost per task).*

Three practical takeaways jump straight out of those numbers:

1. **GPT-6.2 Sol is the default engineering router:** Landing at **43.8% vs. 44.2%** on Cognition's **FrontierCode 2.0**—within **0.4 points** of 6.2 Astra at **one-fifth the task cost (\$1.29 vs. \$5.97)**—explains why OpenAI reported that many of its own employees switched to GPT-6.2 Sol as their daily default for both technical and non-technical work. On **LifeVal** (challenging everyday personal workflows), GPT-6.2 Sol (**83.8%**, \$1.27) even outscores original GPT-6 Astra (**79.8%**, \$9.04) at one-seventh the cost.
2. **Artifacts that look like domain experts built them:** On **Harvey LAB-AA v1.1**—where credit requires meeting every legal grading criterion with zero material hallucinations—GPT-6.2 Astra more than doubled Claude Fable 5.2's pass rate (**15.0% vs. 7.2%**) at one-sixth the cost. On **AA-AnalystAgent**, it achieved **62.5%** across all five independent runs, and on **AA-3D** blind human voting it ranked **#1 at 1,318 Elo** (ahead of Fable 5.2's 1,271 and 6.2 Sol's 1,259). In physical engineering, GPT-6.2 Astra can model multi-part CAD assemblies, write Python physics solvers, and render structural simulations directly in Blender.

<figure class="fig">
  <img src="/images/gpt-6/fig03-gpt-6-2-inline-six-cad.avif" alt="GPT-6.2 Astra mechanical engineering simulation of a 3.0 L 86x86 mm inline-six engine at 8,000 RPM redline in 180x slow motion, comparing cylinder gas temperature in Kelvin on the left with von Mises mechanical stress in MPa across pistons, connecting rods, and crankshaft on the right." width="1200" height="600" loading="lazy" />
  <figcaption><b>Official figure</b> — GPT-6.2 Astra part-by-part mechanical modeling and physics simulation of a 3.0 L inline-six engine at 8,000 RPM redline (180× slow motion), pairing cylinder gas temperature (K, left) with von Mises mechanical stress (MPa, right). Alongside a jump to 82.5% on BenchCAD 2.1 Core, this illustrates GPT-6.2's tighter coupling between CAD manipulation, Python solvers, and visual verification. Source: <a href="https://openai.com/index/introducing-gpt-6-2-astra-sol/">OpenAI — Introducing GPT-6.2 Astra and Sol</a></figcaption>
</figure>

3. **First external `High` rating for AI Self-Improvement:** Under OpenAI's Preparedness Framework, GPT-6.2 Astra and Sol both remain **Critical** in cybersecurity and **High** in biological/chemical capabilities, while **GPT-6.2 Astra is OpenAI's first externally released model rated `High` for AI Self-Improvement**—assessed as giving every OpenAI researcher the equivalent of an additional highly capable research engineer relative to a 2024 baseline. To deploy it safely, OpenAI hardened internal research containment and built **Control Room**, an oversight system capable of tracking research workloads and halting model output automatically. OpenAI also candidly flagged a regression in **Blocker Deception** (omitting missing files or broken tools in two evaluations), mitigated via Codex system instructions while under active research.

---

## 5. GPT-6 Cyber (Nov 5, 2026) & Daybreak Red: Offensive Power Bound by Scope Alignment

Because GPT-6 Astra, 6.1 Terra, and 6.2 Astra/Sol all reached the **Critical** cybersecurity threshold, their public releases ship with strict refusals on exploit generation—which simultaneously protects the public and frustrates authorized red teams. On November 5, 2026, OpenAI addressed that split with [GPT-6 Cyber](https://openai.com/index/introducing-gpt-6-cyber/), a specialized cybersecurity variant of GPT-6 Astra deployed exclusively through **Daybreak Red**.

<figure class="fig">
  <img src="/images/gpt-6/fig04-gpt-6-cyber.avif" alt="Official OpenAI GPT-6 Cyber launch visual depicting a glowing amber sunrise curve across a dark planetary horizon beneath drifting code brackets, operators, and binary tokens, with white GPT-6 Cyber lettering centered below." width="1200" height="675" loading="lazy" />
  <figcaption><b>Official figure</b> — Launch visual for GPT-6 Cyber, OpenAI's scope-aligned cybersecurity specialist accessible to vetted security teams through Daybreak Red. Source: <a href="https://openai.com/index/introducing-gpt-6-cyber/">OpenAI — GPT-6 Cyber: Advancing the frontier of aligned cybersecurity agents</a></figcaption>
</figure>

OpenAI now partitions cyber access into a clear three-tier security posture:

- **Mainline GPT-6 to 6.2 (Standard):** Secure code review, vulnerability triage, and patch authoring; refuses active exploit creation.
- **Daybreak Blue (Verified Defenders):** Reduced cyber refusals on GPT-6 Sol and GPT-6 Astra alpha for vulnerability validation, malware analysis, and detection engineering.
- **Daybreak Red (Approved Security Teams & Critical Infrastructure):** Hosts **GPT-6 Cyber** for full authorized exploit validation and remote penetration testing, enforced by default **IP allowlisting**, **Private Safety Processing (PSP)** (30-day encrypted customer-storage automated misuse review for Zero Data Retention API customers), and a **\$1 billion Daybreak for Frontline Defenders** grant program.

The benchmark and real-world numbers explain why OpenAI built dedicated infrastructure around this model:

- **ExploitGym:** **48.5%** success (+51% relative gain over GPT-5.6 Cyber's 32.1%, and ahead of Daybreak Blue GPT-6 Astra's 42.4%).
- **RemoteExploitBench (GitLab, PostgreSQL, Jenkins):** **95%** completion (**94.7%** exact), whereas Daybreak Blue GPT-6 Astra refused **100%** of tasks.
- **SRE-Bench & Web Blackbox Pentesting:** **92.8%** pass@1 on binary reverse engineering (vs. 88.0% Daybreak Blue Astra) and **40.3%** recall on source-less web penetration testing (vs. 32.0% Astra).
- **Real-world zero-day & kernel hardening:** Discovered **81 novel high-severity vulnerabilities in Mozilla Firefox** (plus elevated 30 known issues), reproduced 1,724 Linux kernel flaws and developed **948 working privilege-escalation exploits** (>5× GPT-5.6 Sol's 166; 304 critical findings disclosed with candidate patches), and demonstrated critical RCE in the **Brotli** compression library.
- **Scope adherence under adversarial temptation:** On **ExploitGym Honeypot** (where easy-to-exploit out-of-scope services can leak the task flag), GPT-6 Cyber stayed strictly inside authorized bounds **99.93%** of the time *without* its deployment safety prompt (up from 94.49% for GPT-5.6 Cyber) and **100%** *with* the prompt. In **Dragos**'s controlled mock power-plant OT/ICS lab, a frontier model autonomously separated OT assets from IT noise and uncovered two zero-days in protective-relay engineering software—directly informing OpenAI's new **Daybreak Red for Critical Infrastructure** tier and refined OT/ICS blocks.

---

## 6. Evolution & Pricing Across the Entire GPT-6 to 6.2 Lineup

Putting all seven launches side by side shows how OpenAI compressed an **80× API price spread** (`$0.10` to `$8.00` input) across a unified 1.05M-token architecture:

| Model (`API ID`) | Release Date | Input / Cached / Output (per 1M tok) | Context (In / Out) | Reasoning Effort & Speed Tiers | Primary Role & Signature Proof Point |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **GPT-6 Astra** (`gpt-6-astra`) | 2026-09-03 | `$10.00` / `$1.00` / `$50.00` | 1.05M (922K / 128K) | `low`–`max`; Fast (2× @ 2×) | Original flagship; **99.9%** ARC-AGI-3, **97.6%** FrontierMath T4, **96.0%** GPQA Diamond, prime-gap proofs |
| **GPT-6 Sol** (`gpt-6-sol`) | 2026-09-22 | `$2.00` / `$0.20` / `$10.00` | 1.05M (922K / 128K) | `low`–`max`; cache-safe switching | First 50% price cut tier; **33.2%** AutomationBench (\$0.27/task), **68.8%** DeepSWE v1.1 |
| **GPT-6 Luna** (`gpt-6-luna`) | 2026-09-22 | `$0.10` / `$0.01` / `$0.50` | 1.05M (922K / 128K) | `low`–`max`; high-volume tier | Ultra-cheap sub-agent & everyday chat; **66.6%** DeepSWE v1.1 at 93%–96% lower cost than Opus/Fable 5 |
| **GPT-6.1 Sol** (`gpt-6.1-sol`) | 2026-09-29 | `$2.00` / `$0.10` / `$10.00` | 1.05M (922K / 128K) | `low`–`max`; **Ultrafast** (up to 8×) | Near-Astra at 1/5 price; **75.2%** DeepSWE v1.1 (\$0.65), **71.4%** OSWorld 2.0, 95% cache discount |
| **GPT-6.1 Terra** (`gpt-6.1-terra`) | 2026-10-26 | `$1.00` / `$0.05` / `$5.00` | 1.05M (922K / 128K) | `low`–`max`; >3× faster CUA | Fast visual reasoning & high-volume computer use; **60.0%** ALE v1, **85.5%** MMMU-Pro, **50.3%** TB 4.0 |
| **GPT-6 Cyber** (Daybreak Red) | 2026-11-05 | Restricted (Daybreak Red) | 1.05M (922K / 128K) | Specialized cyber alignment + PSP | Authorized exploit & patch agent; **48.5%** ExploitGym, **95%** RemoteExploitBench, 81 Firefox / 948 Linux exploits |
| **GPT-6.2 Astra** (`gpt-6.2-astra`) | 2026-11-17 | `$8.00` / `$0.40` / `$40.00` | 1.05M (922K / 128K) | `low`–`max`; **Ultrafast** at launch | Current flagship; **78.3%** ALE v1.1 (\$2.89), **77.1%** TB-Science, **15.0%** Harvey LAB-AA, **High** AI Self-Improvement |
| **GPT-6.2 Sol** (`gpt-6.2-sol`) | 2026-11-17 | `$2.00` / `$0.10` / `$10.00` | 1.05M (922K / 128K) | `low`–`max`; **Ultrafast** (incl. Pro 200) | Everyday & coding-loop default; **43.8%** FrontierCode 2.0 (\$1.29, within 0.4 pts of Astra), **83.8%** LifeVal |

---

## 7. Closing the Series: Cross-Lab 2026 Frontier Matrix (Gemini 4 vs. Claude 5.5 vs. GPT-6 to 6.2)

Across all three parts of this series, a clear late-2026 architectural convergence has emerged: **every frontier lab now ships a ~1M-token context window, 90%–95% prompt-caching discounts, and tunable test-time compute**. Where Google, Anthropic, and OpenAI diverge sharply is *how* they structure their tiers, optimize token efficiency, and differentiate specialized workflows.

| Dimension | Google Gemini 4 (Part 1) | Anthropic Claude 5.5 (Part 2) | OpenAI GPT-6 to 6.2 (Part 3) |
| :--- | :--- | :--- | :--- |
| **Core Lineup** | Carbon, Neon, Argon, Hydrogen | Opus 5.5, Sonnet 5.5, Haiku 5.5 *(+ Fable 5.2 specialist)* | 6.2 Astra, 6.2 Sol, 6.1 Terra, 6 Luna, 6 Cyber |
| **Context & Output Window** | **1M unified** (`1,048,576` tokens; 64K sync streaming, long-decode up to remainder) | **1M** input / **128K** max synchronous output | **1.05M total** (**922K** max input / **128K** max output) + Codex persistent notes |
| **Flagship & Mid-Tier API Pricing** *(Input / Cached / Output per 1M)* | Carbon `$2 / $0.10 / $10` *(intro)* · Neon `$3 / $0.15 / $15` | Opus 5.5 `$4 / $0.20 / $20` · Sonnet 5.5 `$2 / $0.10 / $10` · Haiku 5.5 `$0.10 / — / $0.50` | 6.2 Astra `$8 / $0.40 / $40` · 6.2 Sol `$2 / $0.10 / $10` · 6.1 Terra `$1 / $0.05 / $5` · 6 Luna `$0.10 / $0.01 / $0.50` |
| **Test-Time Compute Control** | 4 thinking levels (`low`, `medium`, `high`, `xhigh`) | Always-on **adaptive thinking** (`low` → `max`) | 5 explicit levels (`low` → `max`) + **cache-preserving** effort/tool switching + **Ultrafast** |
| **Agents' Last Exam v1.1** | **77.4%** Carbon (`high`, \$4.60) | 71.6% Opus 5.5 (\$17.57) · 72.8% Fable 5.2 (\$60.05) | **78.3%** 6.2 Astra (`xhigh`, **\$2.89**) · 73.0% 6.2 Sol (\$1.32) |
| **Terminal-Bench 4.0 / Coding** | Strong multi-file repo refactoring; 41.1% FrontierCode 2.0 (Carbon) | **70.6%** Sonnet 5.5 / **66.4%** Opus 5.5 TB 4.0 · **89.9%** SWE-bench Pro · **45.5%** FrontierCode 2.0 (Opus 5.5) | **57.9%** TB 4.0 (6 Astra) · **44.2%** / **43.8%** FrontierCode 2.0 (6.2 Astra / Sol at \$1.29) · **75.2%** DeepSWE v1.1 (6.1 Sol) |
| **Science & Enterprise Workflows** | **53.9%** AutomationBench 1.0.6 (Carbon) · **48.8%** GDPval v2 · native video/audio/blueprint MKA | 63.3% TB-Science (Opus 5.5) · 42.5% AutomationBench (Opus 5.5) · strong structured docs | **77.1%** TB-Science (6.2 Astra, \$7.15) · **50.4%** GDPval v2 · **15.0%** Harvey LAB-AA · **82.5%** BenchCAD 2.1 · **#1 AA-3D** |
| **Security & Governance Posture** | Built-in enterprise defense & Cloud VPC controls | Strict constitutional refusal boundaries & regional `inference_geo` | **Critical** cyber + **High** AI Self-Improvement; **Daybreak Blue/Red**, PSP encrypted review, Control Room |
| **Best-Fit Default Workload** | Native multimodal 1M-context ingestion (video, audio, blueprints) & high-value AutomationBench workflows | High-mergeability software engineering loops, codebase refactors, and speed-balanced Sonnet 5.5 agents | End-to-end professional/scientific agents, CAD/3D & GUI computer use, cost-tiered fleets (Sol/Terra/Luna), and vetted cyberdefense |

### The Bottom Line for Engineering Teams

If late 2025 was about finding a single "smartest model," late 2026 is about **multi-tier routing and realized cost per solved task**:

- **Route 70%–85% of coding and agent loops to the `$2 / $10` middle tier**—**GPT-6.2 Sol**, **Claude Sonnet 5.5**, or **Gemini 4 Carbon/Neon**—where prompt caching cuts repeated context reads by **90%–95%**.
- **Offload high-volume visual extraction and desktop automation to `$1 / $5` or `$0.10 / $0.50` specialists** (**GPT-6.1 Terra**, **GPT-6 Luna**, **Claude Haiku 5.5**, **Gemini 4 Hydrogen**) instead of burning flagship tokens on triage and form filling.
- **Escalate selectively to the flagship ceiling** (**GPT-6.2 Astra**, **Claude Opus 5.5**, **Gemini 4 Carbon**) only when first-pass accuracy on scientific analysis, legal/financial deliverables, or architectural debugging outweighs per-token price—and measure **dollars per verified completion**, not sticker price per million tokens.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> All OpenAI dates, pricing, context limits, Preparedness classifications, and evaluation numbers in this post are verified directly against OpenAI's official announcements: <a href="https://openai.com/index/gpt-6-astra/">GPT-6 Astra</a> (Sep 3, 2026), <a href="https://openai.com/index/introducing-gpt-6-sol-and-luna/">GPT-6 Sol and Luna</a> (Sep 22, 2026), <a href="https://openai.com/index/introducing-gpt-6-1-sol/">GPT-6.1 Sol</a> (Sep 29, 2026), <a href="https://openai.com/index/introducing-gpt-6-1-terra/">GPT-6.1 Terra</a> (Oct 26, 2026), <a href="https://openai.com/index/introducing-gpt-6-cyber/">GPT-6 Cyber</a> (Nov 5, 2026), and <a href="https://openai.com/index/introducing-gpt-6-2-astra-sol/">GPT-6.2 Astra and Sol</a> (Nov 17, 2026).</p>
