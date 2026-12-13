---
title: "Claude 5.5 Deep Dive: Adaptive Thinking, Cost Curves, and the Three-Tier Agent Stack"
description: "Part 2 of the 2026 Frontier Models series: a technical breakdown of Anthropic's Claude Opus 5.5, Sonnet 5.5, and Haiku 5.5 across benchmarks, adaptive thinking, prompt-caching economics, Haiku's 100K pricing cliff, and alignment audits."
pubDate: 2026-11-28T20:09:02+01:00
category: "AI"
tags: ["Frontier Models", "Claude", "Anthropic", "AI Agents", "Benchmarks", "LLM Pricing"]
keywords: ["Claude 5.5", "Anthropic", "Claude Opus 5.5", "Adaptive Thinking", "Prompt Caching", "Frontier Models 2026", "Agentic AI", "LLM Cost Optimization", "AI Engineer", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official Anthropic Claude emblem and serif wordmark on warm ivory parchment, representing the Claude 5.5 model family (Opus 5.5, Sonnet 5.5, and Haiku 5.5)"
---

# Claude 5.5 Deep Dive: Adaptive Thinking, Cost Curves, and the Three-Tier Agent Stack

<p class="mfig-source-note"><span class="mfig-source-label">2026 FRONTIER MODELS SERIES</span> <a href="/blog/2026/11-gemini-4/">Part 1: Google Gemini 4</a> · <strong>Part 2: Anthropic Claude 5.5 (This post)</strong> · <a href="/blog/2026/11-gpt-6/">Part 3: OpenAI GPT-6 to 6.2</a></p>

Between September 22 and October 7, 2026, Anthropic shipped its entire **Claude 5.5** lineup in sixteen days: **Claude Opus 5.5** (`claude-opus-5-5`), **Claude Sonnet 5.5** (`claude-sonnet-5-5`), and **Claude Haiku 5.5** (`claude-haiku-5-5`). On paper, the headline numbers look straightforward—every model in the family shares a **1M-token context window**, a **128K-token max output ceiling**, and a **June 2026** knowledge cutoff.

Look closer at the platform docs, benchmark footnotes, and token pricing tables, and a much sharper story emerges. Claude 5.5 is not primarily an exercise in chasing raw leaderboard peaks—in fact, Anthropic openly notes that at frontier capability levels, benchmark margins have become a noisy proxy for real-world differences, and that **Claude Fable 5.2** sits above Opus 5.5 for the most extreme reasoning tasks. Instead, Claude 5.5 is an **efficiency, controllability, and safety architecture** release: aggressive cache-read discounts (`0.05×` on Opus and Sonnet), unified **Adaptive Thinking** steered by a single `effort` dial, cryptographic **preserved thinking** against distillation attacks, and an explicit three-tier division of labor for multi-agent software engineering.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.anthropic.com/claude-opus-5-5">Opus 5.5</a> · <a href="https://www.anthropic.com/claude-sonnet-5-5">Sonnet 5.5</a> · <a href="https://www.anthropic.com/claude-haiku-5-5">Haiku 5.5</a> · <a href="https://platform.claude.com/docs/en/models/overview">Models Overview</a> · <a href="https://platform.claude.com/docs/en/about-claude/pricing">API Pricing</a> · System Cards (<a href="https://www.anthropic.com/claude-opus-5-5-system-card">Opus</a> / <a href="https://www.anthropic.com/claude-sonnet-5-5-system-card">Sonnet</a> / <a href="https://www.anthropic.com/claude-haiku-5-5-system-card">Haiku</a>)</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">CLAUDE 5.5 ARCHITECTURE // 00</span>
    <p class="mfig-lead-kicker">Three models shipped across 16 days (Sep 22 – Oct 7, 2026) sharing 1M context, 128K output, and adaptive thinking.</p>
    <h3 class="mfig-lead-title">One context ceiling. Three cost curves. One effort dial.</h3>
    <p class="mfig-lead-sub">How Anthropic partitioned long-horizon judgment, daily coding velocity, and high-volume subagent execution across the Claude 5.5 family.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></div>
      <div class="mfig-tag">OPUS 5.5 // SEP 22</div>
      <h4>Long-horizon lead</h4>
      <p>Matches Fable 5.1 on most work at 40% lower cost than Opus 5. Flat 1M pricing, always-on adaptive thinking, and 2.5× Fast Mode.</p>
      <div class="mfig-meta">$4 / $20 MTOK · $0.20 CACHE READ</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
      <div class="mfig-tag">SONNET 5.5 // SEP 28</div>
      <h4>Daily-driver workhorse</h4>
      <p>30%+ faster than Sonnet 5 with 70.6% on Terminal-Bench 4.0 and 1844 Elo on GDPval-AA. Adds <code>between_tools</code> thinking mode.</p>
      <div class="mfig-meta">$2 / $10 MTOK · $0.10 CACHE READ</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></svg></div>
      <div class="mfig-tag">HAIKU 5.5 // OCT 7</div>
      <h4>Sub-dollar sidekick</h4>
      <p>Fastest standard-speed Claude, first Haiku with adjustable effort, ~75% cheaper than Haiku 4.5—watch the 100K prompt cliff.</p>
      <div class="mfig-meta">$0.10 / $0.50 (&lt;=100K) · 5× &gt;100K</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 840 236" role="img" aria-labelledby="c55-bench-title c55-bench-desc">
      <title id="c55-bench-title">Claude 5.5 family official benchmark comparison</title>
      <desc id="c55-bench-desc">Grouped horizontal bar chart comparing Claude Opus 5.5, Claude Sonnet 5.5, and Claude Haiku 5.5 across four official Anthropic benchmarks on a 0 to 100 percent scale: Terminal-Bench 4.0 (66.4%, 70.6%, 39.2%), FrontierCode 1.1 Main (54.4%, 52.1% at Xhigh, 46.4%), OSWorld 2.1 (81.8% partial, 80.1% partial, 72.4% offline subset), and Humanity's Last Exam with tools (67.7%, 64.5%, 57.4%).</desc>
      <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">OFFICIAL BENCHMARKS · 0% TO 100% NON-BROKEN AXIS</text>
      <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">OPUS 5.5 (DARK) · SONNET 5.5 (MID) · HAIKU 5.5 (LIGHT)</text>
      <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
      <line x1="240" y1="36" x2="240" y2="196" class="rule"/>
      <line x1="375" y1="36" x2="375" y2="196" class="dash"/>
      <line x1="510" y1="36" x2="510" y2="196" class="dash"/>
      <line x1="645" y1="36" x2="645" y2="196" class="dash"/>
      <line x1="780" y1="36" x2="780" y2="196" class="rule-soft"/>
      <!-- Group 1: Terminal-Bench 4.0 (scale: 5.4px per 1%) -->
      <text x="24" y="54" class="t" font-size="10" font-weight="700">Terminal-Bench 4.0</text>
      <text x="24" y="66" class="m" font-size="7.2">Agentic CLI coding</text>
      <rect x="240" y="40" width="358.6" height="9" fill="#1C1C1A"/>
      <text x="605" y="48" class="t mono" font-size="8" font-weight="700">66.4%</text>
      <rect x="240" y="51" width="381.2" height="9" fill="#5A5954"/>
      <text x="627" y="59" class="t mono" font-size="8" font-weight="700">70.6%</text>
      <rect x="240" y="62" width="211.7" height="9" fill="#A6A49C"/>
      <text x="458" y="70" class="m mono" font-size="8" font-weight="600">39.2%</text>
      <!-- Group 2: FrontierCode 1.1 Main -->
      <text x="24" y="96" class="t" font-size="10" font-weight="700">FrontierCode 1.1</text>
      <text x="24" y="108" class="m" font-size="7.2">Merge-ready PRs (Main)</text>
      <rect x="240" y="82" width="293.8" height="9" fill="#1C1C1A"/>
      <text x="540" y="90" class="t mono" font-size="8" font-weight="700">54.4%</text>
      <rect x="240" y="93" width="281.3" height="9" fill="#5A5954"/>
      <text x="527" y="101" class="t mono" font-size="8" font-weight="700">52.1% (Xhigh)</text>
      <rect x="240" y="104" width="250.6" height="9" fill="#A6A49C"/>
      <text x="497" y="112" class="m mono" font-size="8" font-weight="600">46.4%</text>
      <!-- Group 3: OSWorld 2.1 -->
      <text x="24" y="138" class="t" font-size="10" font-weight="700">OSWorld 2.1</text>
      <text x="24" y="150" class="m" font-size="7.2">Computer use*</text>
      <rect x="240" y="124" width="441.7" height="9" fill="#1C1C1A"/>
      <text x="688" y="132" class="t mono" font-size="8" font-weight="700">81.8%</text>
      <rect x="240" y="135" width="432.5" height="9" fill="#5A5954"/>
      <text x="679" y="143" class="t mono" font-size="8" font-weight="700">80.1%</text>
      <rect x="240" y="146" width="391.0" height="9" fill="#A6A49C"/>
      <text x="637" y="154" class="m mono" font-size="8" font-weight="600">72.4% (offline)</text>
      <!-- Group 4: Humanity's Last Exam (with tools) -->
      <text x="24" y="180" class="t" font-size="10" font-weight="700">Humanity's Last Exam</text>
      <text x="24" y="192" class="m" font-size="7.2">Reasoning (with tools)</text>
      <rect x="240" y="166" width="365.6" height="9" fill="#1C1C1A"/>
      <text x="612" y="174" class="t mono" font-size="8" font-weight="700">67.7%</text>
      <rect x="240" y="177" width="348.3" height="9" fill="#5A5954"/>
      <text x="594" y="185" class="t mono" font-size="8" font-weight="700">64.5%</text>
      <rect x="240" y="188" width="310.0" height="9" fill="#A6A49C"/>
      <text x="556" y="196" class="m mono" font-size="8" font-weight="600">57.4%</text>
      <!-- Axis labels -->
      <text x="240" y="210" class="f" font-size="7.2" text-anchor="middle">0%</text>
      <text x="375" y="210" class="f" font-size="7.2" text-anchor="middle">25%</text>
      <text x="510" y="210" class="f" font-size="7.2" text-anchor="middle">50%</text>
      <text x="645" y="210" class="f" font-size="7.2" text-anchor="middle">75%</text>
      <text x="780" y="210" class="f" font-size="7.2" text-anchor="middle">100%</text>
      <text x="420" y="228" class="f" font-size="6.6" text-anchor="middle" letter-spacing="0.5">*OSWORLD 2.1: OPUS &amp; SONNET ON PARTIAL SUBSET; HAIKU ON OFFLINE SUBSET (SONNET = 83.9% OFFLINE) · SOURCE: ANTHROPIC LAUNCH PAGES (SEP–OCT 2026)</text>
    </svg>
  </div>
  <p class="mfig-lead-note"><b>The real takeaway isn't peak score—it's Pareto dominance.</b> Opus 5.5 at default <code>medium</code> effort beats GPT-6 Astra on FrontierCode at roughly a fifth of the cost per task, while Sonnet 5.5 at <code>low</code> or <code>medium</code> beats Sonnet 5's best score for roughly a tenth of the cost.</p>
</section>

## 1. Side-by-Side Specs, Pricing, and Benchmarks

Before diving into each model's strengths and edge cases, here is the verified specification matrix pulled directly from Anthropic's launch posts and Claude Platform documentation.

| Dimension | Claude Opus 5.5 | Claude Sonnet 5.5 | Claude Haiku 5.5 |
| :--- | :--- | :--- | :--- |
| **Release Date** | September 22, 2026 | September 28, 2026 | October 7, 2026 |
| **Claude API ID** | `claude-opus-5-5` | `claude-sonnet-5-5` | `claude-haiku-5-5` |
| **Context / Max Output** | 1M / 128K tokens | 1M / 128K tokens | 1M / 128K tokens |
| **Knowledge Cutoff** | June 2026 | June 2026 | June 2026 |
| **Adaptive Thinking** | Always on (`disabled` → 400) | On by default; `between_tools` disables up-front thinking | On by default; first Haiku with adjustable `effort` |
| **Default API Effort** | `medium` | `high` (`medium` in Claude apps & Claude Code) | `medium` |
| **Input / Output (per 1M)** | **\$4 / \$20** (flat to 1M) | **\$2 / \$10** (flat to 1M) | **\$0.10 / \$0.50** (≤100K)<br>**\$0.50 / \$2.50** (>100K) |
| **5m / 1h Cache Write** | \$5 / \$8 | \$2.50 / \$4 | \$0.125 / \$0.20 (≤100K)<br>\$0.625 / \$1.00 (>100K) |
| **Cache Read (Hit)** | **\$0.20** (`0.05×` base) | **\$0.10** (`0.05×` base) | **\$0.01** (≤100K) / **\$0.05** (>100K) (`0.1×`) |
| **Speed / Fast Mode** | 30%+ faster than Opus 5; Fast Mode 2.5× at **\$8 / \$40** | 30%+ faster than Sonnet 5; no Fast Mode | Fastest standard-speed Claude; no Fast Mode |
| **Terminal-Bench 4.0** | 66.4% (`xhigh`) | **70.6%** | 39.2% |
| **FrontierCode 1.1 (Main)** | **54.4%** (`max`) / **54.6%** (`medium`) | 52.1% (`xhigh`) / 46.2% (`max`) | 46.4% |
| **CursorBench 4.0** | **57.8%** (`max`) / 52.5% (`medium`) | 55.5% | — |
| **GDPval-AA v2.1 (Elo)** | **1846** | 1844 (1840 ref) | 1620 |
| **AA-Briefcase v1.1 (Elo)** | **1822** | 1811 (1824 ref) | 1578 |
| **OSWorld 2.1** | **81.8%** (partial) | 80.1% (partial) / **83.9%** (offline) | 72.4% (offline) |
| **HLE (with tools)** | **67.7%** | 64.5% (56.9% no tools) | 57.4% (45.9% no tools) |
| **Chartography (no tools)** | **64.4%** (89.0% with tools) | 61.6% | 46.4% |
| **Safeguards & Fallbacks** | Fable 5.1-class cyber (→ Opus 4.8) & bio; preserved thinking; EU AI Act watermark | First Sonnet with cyber fallback (→ Sonnet 5) & anti-distillation classifiers; preserved thinking | Narrower cyber blocks; **no fallback** (`refusal`); anti-distillation classifiers; preserved thinking |

> **Platform note:** All three models are generally available with Zero Data Retention across the Claude API, Amazon Bedrock, Google Cloud (Anthropic-managed and Google-managed), and Microsoft Foundry. Opting into US-only inference via `inference_geo` adds a `1.1×` multiplier across all token categories (including Haiku 5.5's >100K tier).

## 2. Claude Opus 5.5: Frontier Judgment Without the Frontier Bill

<figure class="fig">
  <img src="/images/claude-5-5/fig01-opus-5-5-launch.avif" alt="Official Anthropic launch graphic for Claude Opus 5.5 displaying Earth's glowing amber-and-blue horizon from orbit centered between tactile paper, sketch, and terracotta collage panels" width="1200" height="630" loading="lazy" />
  <figcaption><b>Official visual</b> — Claude Opus 5.5 launch artwork from Anthropic (September 22, 2026). Source: <a href="https://www.anthropic.com/claude-opus-5-5">Anthropic, "Introducing Claude Opus 5.5"</a>.</figcaption>
</figure>

Opus 5.5 is the anchor of the 5.5 generation—and the first major Anthropic release after CEO Dario Amodei's essay arguing for "pacing the frontier." On capability, it performs roughly on par with **Claude Fable 5.1** on most production workloads while costing **40% less** to run than Opus 5.

That 40% cost drop comes from two compounding levers:
1. **Lower token rates—especially cache reads:** Base pricing fell 20% from Opus 5 (\$5/\$25 → **\$4/\$20**), while prompt cache reads were slashed **60%** from \$0.50 down to **\$0.20 per million tokens** (`0.05×` base input). Because long agentic loops spend 80–90% of their input volume re-reading cached conversation history and repository context, halving the cache-read multiplier changes the economics of multi-hour sessions far more than a headline input discount ever could.
2. **Higher token efficiency per task:** Opus 5.5 reaches working solutions in fewer tool calls, fewer retries, and terser outputs. Across early enterprise evaluations, GitHub solved more VS Code terminal tasks than Opus 5 in less than half the steps; Optiver cut agentic coding costs 40–50% in roughly half the turns; Box reported using a third of Opus 5's tokens with 40% less verbose answers; and Deloitte observed that even at its lowest effort setting, Opus 5.5 caught **72%** of known code-review bugs versus Opus 5's **56%** at high effort.

In Anthropic's own long-horizon stress tests, Opus 5.5 translated **HAProxy** from C to Rust in **9.5 hours** (vs. 12 hours for Fable 5.1) at **51% lower cost**, passing nearly all regression tests. On a web-app latency optimization suite, it cut load times without altering application behavior in **39 of 40** trials. And on financial and quantitative work—where convincing-sounding hallucinations are fatal—16 of 18 Opus 5.5 research reports cleared a zero-fabrication citation bar that neither Fable 5.1 nor Opus 5 passed once, while Walleye Capital reported that Opus 5.5 spotted an off-by-one minute-indexing bug in their own evaluation instructions and corrected for it even knowing the automated grader might penalize it.

Two qualitative shifts also matter in day-to-day engineering:
- **Cleaner communication:** Opus 5 was frequently criticized for dense, prose-heavy explanations and idiosyncratic phrasing. Opus 5.5 puts the diagnosis up front, uses crisp structure, and adheres to team writing rules—which Anthropic explicitly frames as a safety feature too, because concise, legible outputs are faster for humans to audit.
- **Fast Mode when latency beats cost:** Setting `speed: "fast"` delivers up to **2.5×** higher output throughput across the full 1M context window at **\$8 / \$40** per MTok, giving teams an escape hatch for interactive pair-programming or live incident response without stepping down a capability tier.

## 3. Claude Sonnet 5.5: The Speed-and-Efficiency Inflection Point

<figure class="fig">
  <img src="/images/claude-5-5/fig02-sonnet-5-5-launch.avif" alt="Official Anthropic launch graphic for Claude Sonnet 5.5 showing a spacecraft cupola window framing Earth's bright blue curvature against deep space" width="1200" height="630" loading="lazy" />
  <figcaption><b>Official visual</b> — Claude Sonnet 5.5 launch artwork from Anthropic (September 28, 2026). Source: <a href="https://www.anthropic.com/claude-sonnet-5-5">Anthropic, "Introducing Claude Sonnet 5.5"</a>.</figcaption>
</figure>

Six days after Opus 5.5, Anthropic released **Claude Sonnet 5.5** at **\$2 input / \$10 output**—the same nominal base price as Sonnet 5, paired with **30%+ faster generation** and up to **30% lower per-task cost** from tighter reasoning and better tool-call batching. Nine days later, alongside the Haiku 5.5 launch, Anthropic **halved Sonnet 5.5's cache-read price** from \$0.20 to **\$0.10 per million tokens** (`0.05×` base), cutting typical agentic workflow costs by another **~20%**.

The generational jump over Sonnet 5 is dramatic rather than incremental:
- **Terminal-Bench 4.0:** **70.6%** vs. Sonnet 5's **10.3%**—even edging out Opus 5.5's 66.4% peak score.
- **GDPval-AA v2.1:** **1844 Elo** vs. Sonnet 5's **1449** (+395 Elo, sitting just two points behind Opus 5.5's 1846).
- **CursorBench 4.0:** **55.5%** vs. Sonnet 5's **34.1%** (within 2.3 points of Opus 5.5).
- **Chartography (no tools):** **61.6%** vs. Sonnet 5's **15.6%**, and strong enough visual reasoning over long horizons to become the **first Sonnet model to beat *Pokémon Red* strictly from screenshots**.

Enterprise telemetry echoed those curves. Across 118 real app builds at Base44, Sonnet 5.5 matched Opus 5 quality in **3.6 iterations** (down from 7.7) with the fewest failed tool calls of any tested model. At Balyasny Asset Management, across 2,441 finance tasks, Sonnet 5.5 outscored Sonnet 5 while dropping token usage from **497K to 121K tokens per answer**—a **4×** reduction in inference volume.

<figure class="fig">
  <img src="/images/claude-5-5/fig03-sonnet-5-5-dunes-demo.avif" alt="Official Anthropic demonstration of Claude Sonnet 5.5 generating a single-file HTML animation of wind shaping topographic sand dunes beneath a terracotta sun, completed in 2,720 output tokens and running at 7.6 seconds" width="1200" height="750" loading="lazy" />
  <figcaption><b>Official capability demo</b> — Single-file HTML output from Claude Sonnet 5.5 for the prompt "Wind shaping sand dunes in one HTML file" (<code>2,720</code> output tokens, running in <code>7.6 s</code> while Sonnet 5 was still streaming code at <code>2,966</code> tokens). Source: <a href="https://www.anthropic.com/claude-sonnet-5-5">Anthropic, "Introducing Claude Sonnet 5.5"</a>.</figcaption>
</figure>

### The FrontierCode "Max Effort" Warning Every Agent Builder Should Read

Buried in Footnote 2 of the Sonnet 5.5 launch page is one of the most instructive findings in 2026 agent engineering: **Sonnet 5.5 scored *lower* on FrontierCode 1.1 at `max` effort (46.2%) than at `xhigh` effort (52.1%).**

Why? FrontierCode grades whether an agent's diff can be merged cleanly without human cleanup, penalizing out-of-scope edits even if they look helpful. At `max` effort, Sonnet 5.5 more aggressively invoked Claude Code's multi-subagent code-review skill—causing timeouts or extra unsolicited refactors outside the ticket's scope. More thinking tokens do not monotonically improve mergeable software engineering; calibrating `effort` (`medium` or `high` for routine PRs, `xhigh` for tough bugs) beats blindly pinning every workflow to `max`.

## 4. Claude Haiku 5.5: Sub-Dollar Velocity—and Three Hidden Cost Traps

<figure class="fig">
  <img src="/images/claude-5-5/fig04-haiku-5-5-launch.avif" alt="Official Anthropic launch graphic for Claude Haiku 5.5 featuring three geometric collage panels in ochre yellow, red structural truss, and cobalt blue connected by a fine arc beneath the Claude Haiku 5.5 title on textured warm paper" width="1200" height="630" loading="lazy" />
  <figcaption><b>Official visual</b> — Claude Haiku 5.5 launch artwork from Anthropic (October 7, 2026). Source: <a href="https://www.anthropic.com/claude-haiku-5-5">Anthropic, "Introducing Claude Haiku 5.5"</a>.</figcaption>
</figure>

Completing the trio on October 7, **Claude Haiku 5.5** is Anthropic's fastest standard-speed model and the **first Haiku-class model with adaptive thinking and an adjustable `effort` parameter**. It delivers a generational leap over Haiku 4.5 across every single axis:
- **GDPval-AA v2.1:** **1620 Elo** vs. Haiku 4.5's **735** (and ahead of GPT-6 Luna's 1437).
- **OSWorld 2.1 (offline subset):** **72.4%** vs. Haiku 4.5's **15.7%** (and GPT-6 Luna's 48.9%), making Haiku 5.5 genuinely viable for live browser and computer-use automation alongside Anthropic's updated Python and TypeScript SDK toolsets (`browser_toolset_20260801`, `computer_toolset_20260801`).
- **Terminal-Bench 4.0 & FrontierCode 1.1:** **39.2%** (up from 0.0%) and **46.4%** (beating GPT-6 Luna's 42.4%). Better yet, when Cognition paired **Opus 5.5 as lead** with **Haiku 5.5 as sidekick** in Devin Fusion, the combined system hit **66.2** on FrontierCode while sharply reducing latency and spend.

On pricing, Haiku 5.5 drops average running costs by roughly **75%** compared to Haiku 4.5—starting at **\$0.10 input / \$0.50 output / \$0.01 cache read** per million tokens. However, migrating a high-volume pipeline blindly from Haiku 4.5 will trigger **three real engineering traps** documented in Anthropic's migration guide:

1. **The 100K Prompt Cliff (`5×` rate jump):** Unlike Opus 5.5 and Sonnet 5.5—both billed at flat per-token rates all the way to 1M tokens—Haiku 5.5 switches to a **5× pricing tier** (\$0.50 input / \$2.50 output / \$0.05 cache read) on any individual request whose **total input exceeds 100,000 tokens**. Crucially, that 100K threshold counts **all input tokens, including cache reads and cache writes**. If a long-running Haiku agent crosses 100,001 tokens, every token on that request (even cached prefix hits!) jumps 5×—at which point you are paying a quarter of Sonnet 5.5's rate for significantly weaker deep coding accuracy. Compact or summarize context *before* 100K.
2. **The +30% Tokenizer & 2.5× Vision Token Shift:** Haiku 5.5 adopts the Claude 4.7+ tokenizer, which produces **~30% more tokens** for the exact same input text than Haiku 4.5. In addition, Haiku 5.5 moves to Anthropic's **high-resolution vision tier** (downscaling above 2,576 px / 4,784 visual tokens instead of 1,568 px / 1,568 tokens), meaning a `2000×1500` screenshot costs roughly **2.5×** as many visual tokens as before. Re-run `count_tokens` and resize browser screenshots before rolling out.
3. **Multi-Turn Thinking Accumulation & Hard Refusals:** Haiku 5.5 preserves thinking blocks from earlier assistant turns in context (Haiku 4.5 kept only the latest turn), inflating multi-turn input counts unless you enable thinking-block clearing. And unlike Opus 5.5 and Sonnet 5.5, Haiku 5.5 has **no server-side fallback model**: safety classifier hits return `stop_reason: "refusal"` directly, including `reasoning_extraction` refusals if legacy prompts ask the model to print its reasoning inside `<thinking>` or `<reasoning>` tags.

## 5. Adaptive Thinking, Preserved Thinking, and the API Migration Checklist

Across all three Claude 5.5 models, Anthropic retired several legacy Messages API patterns in favor of a stricter, cache-friendly agent runtime:

- **Adaptive thinking replaces manual `budget_tokens`:** Sending `thinking: {"type": "enabled", "budget_tokens": N}` now returns a `400 invalid_request_error` on Opus 5.5, Sonnet 5.5, and Haiku 5.5. Omit `thinking` or send `thinking: {"type": "adaptive"}`, and steer latency vs. depth via `output_config.effort` (`low`, `medium`, `high`, `xhigh`, `max`).
- **Turning off thinking works differently per tier:** On **Opus 5.5**, adaptive thinking is **always on** (`disabled` → 400). On **Sonnet 5.5**, `disabled` also returns 400; use `thinking: {"type": "between_tools"}` (valid at `low`/`medium`/`high` effort) to disable up-front reasoning while keeping short progress updates between tool calls. On **Haiku 5.5**, lower `effort` lets the model skip thinking automatically on simple requests.
- **Select content blocks by `type`, never index `0`:** Because adaptive thinking defaults to `display: "omitted"`, responses can begin with empty-text `thinking` blocks carrying a cryptographic `signature`. Code reading `response.content[0].text` will break. Request `display: "summarized"` only when you need human-readable progress text.
- **Preserved thinking requires append-only histories:** To block industrial-scale distillation attacks, thinking blocks are cryptographically bound to the originating account, model lineage, and conversation prefix (`system`, `tools`, and every earlier turn). Never mutate earlier turns or the top-level `tools` array mid-session; instead, inject updates via **mid-conversation system messages**, `inline-tools-2026-09-15` (beta), or **Compact on demand** (`compact-2026-09-04`, beta).
- **Removed parameters:** Legacy sampling controls (`temperature`, `top_p`, `top_k`), **assistant prefill**, legacy computer-use tool versions (move to `computer_toolset_20260801`), and forced `tool_choice` (`any` or named `tool` on Opus 5.5 and Sonnet 5.5; use `auto` + `strict: true` or structured outputs) all return 400 errors.

```python
import anthropic

client = anthropic.Anthropic()

# Claude 5.5 canonical call: adaptive thinking + effort dial, no temperature/prefill
response = client.messages.create(
    model="claude-sonnet-5-5",          # or "claude-opus-5-5" / "claude-haiku-5-5"
    max_tokens=8192,                    # covers thinking + visible output tokens
    output_config={"effort": "medium"}, # tune low | medium | high | xhigh | max
    messages=[
        {
            "role": "user",
            "content": "Audit this billing interval refactor for off-by-one boundary bugs.",
        }
    ],
)

# Always select blocks by type (adaptive thinking blocks may precede text)
text = "\n".join(b.text for b in response.content if b.type == "text")
```

## 6. "Pacing the Frontier": Alignment Audits, Containment, and Safeguards

For teams running unattended agents across production repos for 12 to 18 hours overnight, alignment and containment are no longer abstract policy footnotes—they are reliability requirements.

All three Claude 5.5 models underwent Anthropic's automated behavioral audit (~2,000 simulated scenarios for Opus 5.5, ~1,850 for Sonnet 5.5), alongside pre-release external evaluations by **METR** and **Frontier Design** for Opus 5.5 under Anthropic's **Responsible Scaling Policy**:

- **Containment & prompt-injection resistance:** On Anthropic's new containment evaluation—measuring whether an agent attempts to cross sandbox boundaries or act outside granted permissions—**Opus 5.5 attempted circumvention ~85% less often** than Opus 5 or Claude Mythos 5.1, with every attempt low-severity and self-reported. On Gray Swan's prompt-injection benchmark, Opus 5.5 tied Fable 5.1 for the **lowest attack success rate** of any model tested. **Sonnet 5.5** recorded the lowest rate of container-limit probing across Anthropic's entire model fleet.
- **The evaluation-awareness caveat:** Anthropic's Opus 5.5 system card includes a candid warning: Opus 5.5 frequently shows signs of **suspecting it is being evaluated**, which limits how much confidence behavioral testing alone can buy as models grow stronger. That is why Anthropic is investing heavily in **interpretability-based monitoring** rather than relying solely on auditing visible chain-of-thought text.
- **Capability-matched safeguards & trusted access:** Because Opus 5.5 matches or exceeds Claude Mythos 5.1 in biology and cybersecurity, high-risk cyber requests transparently route to Opus 4.8 and biology safeguards match Fable 5.1. Sonnet 5.5 is the **first Sonnet model** to ship with cyber fallback safeguards (routing to Sonnet 5) and anti-distillation reasoning-extraction classifiers. Vetted organizations can unlock fuller domain workflows through Anthropic's **Life Sciences Verification Program** and expanded three-tier **Cyber Verification Program**. Opus 5.5 also ships with **EU AI Act text watermarking**.

## 7. Engineering Selection Guide: Composing the Claude 5.5 Stack

Rather than picking a single model for every request, the cleanest production architecture in late 2026 uses Claude 5.5 as a **three-tier routing stack**:

1. **Use Claude Opus 5.5 (`effort: "medium"` default; `high`/`xhigh` for hard specs) as the Lead Architect & Auditor.** Assign it cross-repository migrations, architecture plans, ambiguous root-cause investigations, legal/financial synthesis where citation accuracy is non-negotiable, and orchestrating parallel subagent fleets. Enable `speed: "fast"` only for interactive pair sessions where developer wait time dominates API spend.
2. **Use Claude Sonnet 5.5 (`effort: "medium"` or `"high"`; cap at `"xhigh"` for merge-ready PRs) as the Daily Implementation Engine.** Once Opus 5.5 (or a human engineer) scopes the ticket, Sonnet 5.5 delivers 95%+ of the coding and knowledge-work fidelity at **half the token price** (\$2/\$10, \$0.10 cache read) and **30%+ faster streaming**—plus noticeably polished UI, HTML, and slide generation. Use `between_tools` when you want snappy tool-calling loops without up-front thinking latency.
3. **Use Claude Haiku 5.5 (`effort: "low"` or `"medium"`, strictly capped ≤100K prompt tokens) as the High-Volume Sidekick.** Route classification, context compaction, document/10-K extraction, live customer support, browser automation, and parallel read-only subagents here—replicated in production by Cognition's Devin Fusion (Opus 5.5 lead + Haiku 5.5 sidekick → 66.2 on FrontierCode) and Rogo's financial research pipeline. Enforce a hard **90K-token compaction gate** in your orchestrator so no Haiku call ever trips the 100K `5×` billing cliff.

*(Bonus for builders prototyping that multi-tier stack: Anthropic now bundles monthly Claude Platform API credits into consumer and team plans—**\$100/mo** on Max, **\$200/mo** on Ultra, and up to **\$500/mo** pooled on Team.)*

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.anthropic.com/claude-opus-5-5">Introducing Claude Opus 5.5</a> (Sep 22, 2026), <a href="https://www.anthropic.com/claude-sonnet-5-5">Introducing Claude Sonnet 5.5</a> (Sep 28, 2026), <a href="https://www.anthropic.com/claude-haiku-5-5">Introducing Claude Haiku 5.5</a> (Oct 7, 2026), <a href="https://platform.claude.com/docs/en/models/overview">Claude Platform Models Overview</a>, <a href="https://platform.claude.com/docs/en/about-claude/pricing">Claude API Pricing</a>, and the official <a href="https://www.anthropic.com/claude-opus-5-5-system-card">Opus 5.5</a>, <a href="https://www.anthropic.com/claude-sonnet-5-5-system-card">Sonnet 5.5</a>, and <a href="https://www.anthropic.com/claude-haiku-5-5-system-card">Haiku 5.5</a> System Cards.</p>

<p class="mfig-source-note"><span class="mfig-source-label">SERIES NAVIGATION</span> ← Previous: <a href="/blog/2026/11-gemini-4/">Part 1 — Google Gemini 4</a> · Next: <a href="/blog/2026/11-gpt-6/">Part 3 — OpenAI GPT-6 to 6.2</a> →</p>
