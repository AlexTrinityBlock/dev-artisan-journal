---
title: "Lauren Tan's 7 Layers of Deterministic Agent Engineering"
description: "An evidence-based teardown of Lauren Tan's AI Engineer Code Summit 2026 talk and 7-layer checklist: how SpaceXSI's Grok Bot team reached ~11,000 PRs/month with a ~0.5% revert rate, honest performance trade-offs, Dune's hard walls, banning 98% of comments, and shifting 70% of tokens to verification."
pubDate: 2026-12-23
category: "AI Engineering"
tags: ["AI Agents", "Software Engineering", "Code Quality", "Static Analysis", "Formal Verification", "Cursor"]
keywords: ["Lauren Tan poteto", "All Code Is Slop Except Mine", "SpaceXSI Grok Bot", "deterministic agent engineering", "Inverse Trust Pyramid", "poteto pyramid", "7 layers deterministic engineering", "AI coding agents auto-merge", "11000 PRs a month", "PR revert rate coding agents", "stop growing AGENTS.md", "ban useEffect product code", "Electron Dune framework boundaries", "ban code comments lint diagnostics", "AI agent runtime verification CDP", "TLA+ Lean Bombadil AI agents", "pstack Cursor plugin", "statechart skill AI verification", "software factory critique", "70 percent tokens verification"]
author: "Alex Trinity"
featured: false
readTime: "15 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official title slide illustration from Lauren Tan's AI Engineer Code Summit 2026 talk All Code Is Slop (Except Mine)"
---

# All Code Is Slop (Except Mine): Lauren Tan's 7 Layers of Deterministic Agent Engineering

When an AI coding agent can open pull requests faster than any human can read diffs line by line, traditional code review quietly breaks down. At the **AI Engineer Code Summit 2026**, **Lauren Tan** (`@poteto`) — core Grok Bot engineer at **SpaceXSI**, React Core team member who helps build and maintain the React Compiler, and formerly of Meta, Netflix, and Cursor — delivered a blunt 17-minute thesis titled *"All Code Is Slop (Except Mine)"* (by the closing joke, she flips it to *"(Except Yours)"*). Her point is not that AI agents cannot ship real software. It is that once generation becomes virtually free, the engineer's job stops being manual line-by-line diff inspection and becomes designing a **deterministic environment** where the codebase governs itself.

This breakdown synthesizes Lauren Tan's official talk, slides, and December 7, 2026 X checklist alongside her open-source `pstack` Cursor plugin. Where helpful, it also references **XiaoHu.AI**'s secondary explainer strictly as commentary — keeping Lauren Tan's primary talk data and claims clearly separated from any external third-party telemetry.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI</a> · <a href="https://www.youtube.com/watch?v=O_zcc6Xl12g" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine)</a> · <a href="https://x.com/poteto/status/2130046873268334977" target="_blank" rel="noopener noreferrer">Lauren Tan (@poteto) on X: The 7-layer checklist beyond 'software factory'</a> · <a href="https://github.com/cursor/plugins/tree/main/pstack" target="_blank" rel="noopener noreferrer">cursor/plugins/tree/main/pstack</a> · <a href="https://github.com/antithesishq/bombadil" target="_blank" rel="noopener noreferrer">antithesishq/bombadil</a> · <a href="https://xiaohu.ai/en/article/lauren-tan-all-code-is-slop/" target="_blank" rel="noopener noreferrer">SpaceXSI's Lauren Tan (poteto): 11,000 PRs a Month, 0.5% Revert Rate, and 7 Layers of Deterministic Engineering</a></p>

---

## 1. The Numbers: Headline Claims vs. Exact Slide Data

Headlines around the talk quote **"~3,000 personal PRs a month,"** **"~11,000 team PRs a month,"** and a **"~0.5% revert rate."** The official slide deck backs those rounded figures up while revealing the full trajectory — and an important caveat on what "revert rate" actually measures.

| Metric | Headline Figure | Exact Slide / Talk Data | Caveat / Context |
| :--- | :--- | :--- | :--- |
| **Personal PR volume (Lauren Tan)** | ~3,000 PRs/month | **68 (Mar) → 3,127 (Oct)**; chart total **10,732 PRs** | Largest jump: **July (1,113) → August (2,401)** (more than 2×); many auto-merged while she slept |
| **Daily review load comparison** | ~100× shift | **~3 colleague PRs/day (2024) → ~300 PRs/day** | Illustrates why human line-by-line diff review does not scale |
| **Team PR volume (Grok Bot)** | ~11,000 PRs/month | **809 (Jun) → 1,784 (Jul) → 4,203 (Aug) → 5,648 (Sep) → 10,926 (Oct)** | 5-month total **23,370 PRs**; October alone was nearly half; stable desktop client ships **~once a day** |
| **Active contributors (≥1 merged PR)** | 227 contributors | **15 (Jun) → 48 (Jul) → 95 (Aug) → 163 (Sep) → 227 (Oct)** | Slide dashed line marks **Aug 11 launch**; Oct mix: 1 (1,000+), 22 (100–999), 77 (10–99), 78 (2–9), 49 (1 PR) |
| **PR revert rate** | ~0.5% | Settled around **~0.5%** as volume climbed | **Explicit caveat from Tan:** counts *reversions only*; bugs fixed later in a new forward PR escape this count |

Notice the contributor distribution noted in the October breakdown: while **1-PR contributors** stayed flat at **49** between September and October, the **10–99 PR** cohort expanded from **50 to 77** (overall 23 core contributors + 204 occasional contributors). That signals repeat contribution rather than just one-off drive-by fixes.

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-personal-prs.avif" alt="Official slide showing Lauren Tan's personal merged PRs rising from 68 in March to 3,127 in October for a total of 10,732 PRs" loading="lazy" decoding="async" /><figcaption><strong>Figure 1 — Personal PR growth.</strong> Merged PRs rose every month from 68 in March to 3,127 in October (chart total: 10,732), with the steepest jump between July (1,113) and August (2,401). Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-team-prs.avif" alt="Official slide showing Grok Bot team merged PRs growing from 809 in June to 10,926 in October for a 5-month total of 23,370 PRs" loading="lazy" decoding="async" /><figcaption><strong>Figure 2 — Grok Bot team PR volume.</strong> Monthly merges grew from 809 in June to 10,926 in October (23,370 over five months), while the desktop client maintained roughly a daily stable release cadence. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-contributors.avif" alt="Official slide showing Grok Bot contributor growth from 15 in June to 227 in October with an August 11 launch marker" loading="lazy" decoding="async" /><figcaption><strong>Figure 3 — Contributor growth.</strong> Contributors with at least one merged PR climbed from 15 in June to 227 in October, with the dashed line marking the August 11 launch. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

---

## 2. Performance Scorecard: Wins and Honest Trade-Offs

Velocity means little if the desktop client turns sluggish. Rather than cherry-picking only green numbers, Tan's official performance scorecard compares the app against a **May baseline** and puts both the **improvements** and the **regressions** on the same slide.

| Benchmark (vs. May Baseline) | Before | After | Change | Direction |
| :--- | :--- | :--- | :--- | :--- |
| **Cold launch** | 2,304 ms | 1,395 ms | **−39%** | Improved |
| **Median typing latency (long chats)** | Baseline | — | **−65%** | Improved |
| **Opening & switching chats** | Baseline | — | Faster than launch | Improved |
| **Window resizing** | 3.0 ms | 6.9 ms | **+130% (slower)** | Regressed (trade-off) |
| **Idle memory usage** | 488 MiB | 545 MiB | **+11.7% (+57 MiB)** | Regressed (trade-off) |

Including the two regressions matters: high-throughput agent engineering is not magic. It delivered dramatic gains on the hottest user paths (startup and typing) while leaving measurable trade-offs in resize responsiveness and idle RAM that still require explicit engineering focus. *(Note: secondary commentary on XiaoHu.AI also links to separate third-party telemetry citing 22,000 developers, +66% output, and +242.7% production incidents per PR; those numbers do **not** come from Lauren Tan's talk or SpaceXSI.)*

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-perf-scorecard.avif" alt="Official performance scorecard slide comparing May baseline against current Grok Bot desktop metrics, showing cold launch and typing wins alongside window resize and idle memory regressions" loading="lazy" decoding="async" /><figcaption><strong>Figure 4 — Performance scorecard.</strong> Cold launch dropped from 2,304 ms to 1,395 ms (−39%) and long-chat typing latency fell −65%, while window resizing slowed (3.0 → 6.9 ms) and idle memory rose (488 → 545 MiB). Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

---

## 3. The Inverse Trust Pyramid: "Code Is Memory"

Most teams respond to messy agent output by stuffing more rules into `AGENTS.md`. Lauren Tan argues that approach places too much weight on the weakest, most non-deterministic layer. Her **Inverse Trust Pyramid** (often dubbed the **"Poteto pyramid"**) ranks engineering investments from the widest, cheapest, most deterministic foundation at the top down to the narrowest, costliest bottleneck at the bottom tip:

1. **Codebase** — Clean APIs, deep modules, clear boundaries, continuous refactoring. ***"Code is memory."***
2. **Static analysis** — Custom lint rules, type checkers, compilers, dependency analyzers, automated tests, and CI gates.
3. **Verification** — Runtime verification (driving the real UI) and formal verification (mathematical proofs and model checking).
4. **Prose** — Rules, skills, and `AGENTS.md` kept intentionally thin for genuine judgment calls.
5. **Human review** — The narrowest tip and most expensive resource; reserved for architecture and product intent.

Why does **codebase** sit at the very top? Because agents learn by pattern-matching what already exists in the repository. Tan uses a **gardening analogy**: underground stems connect **"one weed (one workaround)"** to an entire row of lookalikes (**"the pattern"**). Every ugly hack left in the tree increases the probability that the next agent will faithfully clone it.

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-trust-pyramid.avif" alt="Official slide illustrating Lauren Tan's Inverse Trust Pyramid with codebase at the widest top tier down to human review at the tip" loading="lazy" decoding="async" /><figcaption><strong>Figure 5 — Official Inverse Trust Pyramid slide.</strong> Trust and leverage flow from deterministic codebase structure, static analysis, and verification down to thin prose and scarce human review. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/fig-trust-pyramid.svg" width="600" height="984" alt="Editorial monochrome diagram of the Inverse Trust Pyramid showing cost, determinism, and role for each of the five layers" loading="lazy" decoding="async" /><figcaption><strong>Figure 6 — Editorial breakdown of the Inverse Trust Pyramid.</strong> Higher layers carry zero per-token recurring prompt cost and execute deterministically; lower layers consume human or agent judgment on every change.</figcaption></figure>

---

## 4. The 7 Layers of Deterministic Agent Engineering

In her **December 7, 2026 X post**, Lauren Tan dismissed the buzzword `"software factory"` as a semantically diffused *"meaningless weasel word"* and laid out a **7-layer checklist** for deterministic agent engineering. Notice the hard boundary: **Layers 1–6** push decisions into deterministic code and tools you own with zero vendor lock-in. Only **Layer 7** relies on probabilistic agent judgment — and every rule placed there must be validated with **evals**.

| Layer | Type | Core Principle | Concrete Practices & Tools |
| :--- | :--- | :--- | :--- |
| **1. Codebase shape** | Deterministic | *The right thing is the easy thing* | Type systems, making illegal states unrepresentable, refinement types; deep modules, clear boundaries; AST codemods instead of regex find-and-replace; deleting dead code and legacy APIs |
| **2. Static analysis** | Deterministic | *Catches problems before anything runs* | Type checking, custom lint rules, formatters; architecture & import-boundary checks, dependency rules; dead code and unused-export detection |
| **3. Testing** | Deterministic | *Checks behavior on examples* | Integration & E2E tests (less reliance on brittle unit tests); snapshot/expect & golden tests; property-based testing, fuzzing; model-based, differential & contract tests; mutation testing |
| **4. Formal methods** | Deterministic | *Proves behavior on all inputs* | TLA+ model checking; Lean or Coq proof assistants; Z3 SMT solvers; design by contract |
| **5. Runtime checks** | Deterministic | *What actually happens in production* | Runtime verification, assertions, invariants; deterministic simulation testing (FoundationDB, Antithesis), record & replay; observability, tracing, feature flags, canary releases |
| **6. The feedback loop** | Deterministic | *Makes layers 1–5 usable by agents* | CI gates, hermetic & reproducible builds, sandboxed environments; fast test loops, eval harnesses |
| **7. Agent judgment** | Probabilistic *(needs evals)* | *Only for what no tool above can decide* | Rules, skills, prompts, code review — every instruction must be eval-ed to confirm it actually improves outcomes |

*(Source note: the 7-layer phrasing above is synthesized from XiaoHu.AI's read of Lauren Tan's December 7, 2026 X post, since X requires client-side JavaScript rendering.)*

---

## 5. Dune's Two Hard Walls

Grok Bot runs on **Dune**, SpaceXSI's custom Electron client framework. Rather than begging agents in prose to "write clean React" or "respect process boundaries," Dune enforces **two hard structural walls**:

1. **Banning React's `useEffect` in product code:** `useEffect` is allowed only inside carefully audited framework APIs and banned everywhere else in product code. Removing it wipes out an entire category of subtle infinite loops, stale-closure bugs, and endless review debates about whether an effect is "justified."
2. **Directory structure as context + strict dependency enforcement:** Dune splits `electron-renderer/` and `electron-main/` at the top level. Custom lint rules and a dependency graph analyzer forbid cross-imports — ***"not even types."*** Any type needed by both sides must live in `shared/`. Tan also highlights filename signaling from `tibo.dog`, where `src/sim/tick.hot.ts` tells both humans and agents at a glance: *runs every tick, zero allocations*.

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-dune-boundaries.avif" alt="Official slide showing Dune's directory structure separating electron-renderer and electron-main with not even types allowed across the boundary, plus shared and tick.hot.ts" loading="lazy" decoding="async" /><figcaption><strong>Figure 7 — Dune's hard directory boundaries.</strong> `electron-renderer/` and `electron-main/` cannot import from each other — not even types. Shared definitions move to `shared/`, turning architecture into an enforceable lint error. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

---

## 6. Unsolicited Markdown, the Timer Cascade, and Why 98% of Comments Died

Two of the sharpest moments in Tan's talk explain why **prose rots** while **static rules compound**.

First, her slide jokes about stopping agents from writing unsolicited Markdown: a human holds up an `.md` file asking *"Source?"* and the robot replies *"I made it up."* Second, she walks through the real **Cursor timer cascade** that shows how a single workaround metastasizes in a codebase:

- **September 9:** A zero-delay `setTimeout` is added to fix a UI flicker while bridging VS Code's imperative style with React's declarative rendering model.
- **October 3:** That workaround gets copied into a shared module, accumulating `setTimeout`, `requestAnimationFrame`, and `requestIdleCallback`.
- **October 17:** The codebase has **183 timers**. Constantly allocating and tearing down timers triggers heavy **garbage collection (GC) pauses**, producing visible UI lag.

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-timer-cascade.avif" alt="Official slide showing the Cursor timer cascade timeline from September 9 to October 3 to October 17 reaching 183 timers" loading="lazy" decoding="async" /><figcaption><strong>Figure 8 — The Cursor timer cascade.</strong> From one zero-delay `setTimeout` on September 9 to a shared module on October 3 to 183 timers triggering GC pauses by October 17 — a textbook illustration of "one weed becoming the pattern." Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

Tan's response to both stale prose and copy-pasted hacks was ruthless:

- **Slash code comments:** On **July 31**, the repository held **65,824 comments**. By the time of the talk, that number dropped to **1,227** — a **~98.1% reduction** (Tan describes it as banning **99% of comments**).
- **Climb the lint-rule staircase:** Between July and November 1, custom lint rules stepped steadily upward: **`7 → 17 → 38 → 90 → 139 → 149 → 157 → 167`**. Every recurring agent mistake got encoded once as a rule or structural fix.

Why trade comments for **lint diagnostics**? A comment costs tokens every time an agent reads the file, goes stale silently, and relies on the model choosing to obey it. A lint diagnostic costs **zero tokens when the code is clean**, fires deterministically only on violation, and points straight to the approved fix.

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-comment-reduction.avif" alt="Official slide comparing 65,824 code comments on July 31 against 1,227 comments at talk date" loading="lazy" decoding="async" /><figcaption><strong>Figure 9 — Comment elimination.</strong> Code comments fell from 65,824 on July 31 to 1,227 at talk time (~98.1% reduction), cutting stale prose that agents otherwise copy or trust blindly. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-lint-staircase.avif" alt="Official slide showing custom lint rule count climbing in a staircase from 7 to 17 to 38 to 90 to 139 to 149 to 157 to 167 between July and November 1" loading="lazy" decoding="async" /><figcaption><strong>Figure 10 — The lint-rule staircase.</strong> Custom rules grew from 7 to 167 between July and November 1, converting every repeated review correction into a zero-token-on-pass automated gate. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

---

## 7. Runtime & Formal Verification and the 70% Token Shift

Static rules stop known bad patterns, but they cannot prove that a complex UI feels right or that a distributed notification flow never drops a state. Grok Bot layers **runtime verification** and **formal methods** right behind static analysis:

- **Feature Map:** A user-perspective site map giving humans and agents a shared vocabulary for features, user flows, and expected proof artifacts.
- **Reusable CLI drivers via CDP:** Instead of burning tokens rediscovering how to click buttons, skills package CLI drivers built on **Chrome DevTools Protocol (CDP)** to open screens (such as Settings), capture DOM snapshots, and save `proof.png`.
- **Statechart skill (`pstack`):** Renders the state machine from the user's point of view so reviewers can compare intended transitions directly against screenshots or video recordings.
- **Three heavier verification engines:**
  - **TLA+ (model checking):** Exhaustively checks cross-device notification flows across all reachable states inside the specification model.
  - **Lean (proof assistant):** Mathematically proves properties of a custom virtualization library algorithm to rule out flicker and jitter.
  - **Bombadil (property-based UI fuzzing):** Open-source UI fuzzing tool (`antithesishq/bombadil`) that hammers the UI against declared invariants — and has already caught real UI bugs.

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-runtime-verification.avif" alt="Official slide showing a Feature Map and a CLI driver clicking Settings to save proof.png during runtime verification" loading="lazy" decoding="async" /><figcaption><strong>Figure 11 — Runtime verification in action.</strong> A Feature Map pairs with a reusable CDP CLI driver that navigates Settings, inspects state, and emits `proof.png` instead of re-deriving click scripts from scratch. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

That verification investment flips how tokens are spent. In the talk, Tan cites two posts from **Cindy Sridharan**: on **May 15**, subtle bugs inside merged AI-generated PRs required days of manual verification to untangle. By her **November 5** follow-up, after building a structured verification workflow, Sridharan was spending **~70% of daily tokens verifying patches** and only **~20–30% creating them**. Tan notes she spends most of her own tokens the same way, mapped across a multi-stage pipeline: pre-production (unit tests, formal verification) → deployment (load tests) → release (canarying) → post-release (tracing, real user monitoring).

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-token-spend.avif" alt="Official slide citing Cindy Sridharan's November 5 follow-up showing approximately 70 percent of tokens spent verifying patches and 20 to 30 percent creating them" loading="lazy" decoding="async" /><figcaption><strong>Figure 12 — The token budget inversion.</strong> Once generation is cheap, mature workflows spend ~70% of tokens on verification and ~20–30% on authoring. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em> (citing Cindy Sridharan).</figcaption></figure>

---

## 8. "Don't Automate a Bad Loop" and the Grok Bot Outer Loop

Spinning up cloud agents on top of a flaky repository just manufactures slop in parallel. Tan's rule is simple: **fix the inner loop before automating the outer loop**, following a strict four-step sequence:

1. **Stop the bleeding first:** Add a lint rule or compiler check to block recurring mistakes immediately.
2. **Pull the weeds:** Delete or refactor bad legacy examples so agents stop copying them into new PRs.
3. **Build verification:** Equip agents with runtime and formal verification tools for a reliable single-change inner loop.
4. **Scale last:** Only wire up automated triggers and parallel cloud agents once a single change can verify itself safely.

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/fig-automation-sequence.svg" width="600" height="864" alt="Editorial monochrome diagram showing the four-step automation sequence: stop the bleeding, pull the weeds, build verification, and scale last" loading="lazy" decoding="async" /><figcaption><strong>Figure 13 — Don't automate a bad loop.</strong> Parallel agents multiply whatever quality your inner loop produces; lock down static checks, clean existing patterns, and verify single changes before scaling triggers.</figcaption></figure>

Once that inner loop holds, SpaceXSI's **Grok Bot Outer Loop** becomes safe to run autonomously. Signals arrive from **X feedback, Linear tickets, Slack messages, scheduled jobs, monitoring alerts, or cutting a release**. Cutting a release automatically kicks off a **Cursor project** that boots the new build, fuzzes it like a real user, opens a fix PR for every bug discovered, and **auto-merges** it — safe only because every patch must clear Dune's boundaries, static checks, and runtime verification first.

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-outer-loop.avif" alt="Official slide showing Grok Bot's outer loop receiving X, Linear, Slack, schedules, and alerts, routing into a shared Grok bot and inner verification loop" loading="lazy" decoding="async" /><figcaption><strong>Figure 14 — The Grok Bot outer loop.</strong> External signals and release cuts trigger automated Cursor projects that fuzz the build, open fix PRs, and auto-merge after clearing deterministic gates. Source: <em>Lauren Tan / AI Engineer Code Summit 2026</em>.</figcaption></figure>

---

## 9. Inside `pstack`: Open-Source Skills You Can Inspect Today

Lauren Tan published her workflow patterns as the open-source **`pstack`** ("poteto stack") Cursor plugin at [`cursor/plugins/tree/main/pstack`](https://github.com/cursor/plugins/tree/main/pstack). Rather than hiding behind abstract slogans, each discipline ships as an inspectable `SKILL.md`:

| Skill | Exact `SKILL.md` Source | Purpose |
| :--- | :--- | :--- |
| **`poteto-mode`** | [`pstack/skills/poteto-mode/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md) | Main entry-point shortcut bundling 22 engineering playbooks |
| **`statechart`** | [`pstack/skills/statechart/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/statechart/SKILL.md) | Visualizes state machines from the user's perspective for review |
| **`no-comments`** | [`pstack/skills/no-comments/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/no-comments/SKILL.md) | Enforces comment-free code in favor of clear naming and lint diagnostics |
| **`create-verification-skill`** | [`pstack/skills/create-verification-skill/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md) | Scaffolds reusable runtime verification skills and drivers |
| **`create-formal-verification-skill`** | [`pstack/skills/create-formal-verification-skill/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/create-formal-verification-skill/SKILL.md) | Scaffolds formal verification workflows (model checking / proofs) |
| **`principle-encode-lessons-in-structure`** | [`pstack/skills/principle-encode-lessons-in-structure/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-encode-lessons-in-structure/SKILL.md) | Core principle: turn recurring lessons into enforceable code structure |

---

## 10. Glossary of Terms & Acronyms

For readers stepping into deterministic agent engineering or formal methods for the first time, here is a plain-language reference for every key term mentioned in the talk and checklist:

| Term / Acronym | Plain-Language Explanation & Analogy |
| :--- | :--- |
| **PR (Pull Request) & Auto-merge** | A proposed bundle of code changes submitted for review and automated checks before joining the main branch. Auto-merge merges it automatically once every required gate passes. |
| **Revert Rate** | The percentage of merged PRs that had to be undone because they broke something. Note that bugs patched later in a *new* forward PR do not show up in this number. |
| **Slop (AI code slop)** | Bloated, low-quality, or blindly copy-pasted code generated quickly without care for architecture or long-term maintainability. |
| **SpaceXSI / Grok Bot / Dune** | SpaceXSI's desktop AI client (**Grok Bot**) built on **Dune**, an internal Electron framework with strict structural guardrails. |
| **Electron (`main` vs. `renderer`)** | A desktop app framework wrapping web UI. `main` handles privileged background work; `renderer` draws the screen. Blocking `renderer` makes the app visibly stutter. |
| **`useEffect` (React Hook)** | A React API for syncing components with external systems. Powerful, yet notorious for subtle infinite loops and race conditions when judgment is required. |
| **GC (Garbage Collection) Pause** | A brief freeze when a runtime cleans up unused memory — like pausing a kitchen to sweep the floor. Creating and destroying 183 timers triggered heavy pauses. |
| **`setTimeout` / `requestAnimationFrame` / `requestIdleCallback`** | Three JavaScript/browser scheduling APIs used to delay work (after a delay, before the next display frame, or during idle time). Overusing them causes timer churn and GC pauses. |
| **CI / CLI / E2E / DOM** | **CI** (Continuous Integration: automated checks on every PR); **CLI** (Command-Line Interface: text-based tool agents can script); **E2E** (End-to-End test: testing a full user flow); **DOM** (Document Object Model: live web-page structure inspected during verification). |
| **ms / MiB** | **ms** (milliseconds, 1/1,000 of a second) measures latency; **MiB** (mebibytes, 1,024 × 1,024 bytes — binary megabytes, slightly larger than decimal MB) measures RAM usage. |
| **`AGENTS.md` / Rules / Skills / Evals** | Markdown instruction files guiding agents (`AGENTS.md`), reusable workflow recipes (skills), and automated tests checking whether an instruction actually improves results (evals). |
| **AST Codemod (Abstract Syntax Tree)** | Syntax-aware automated code refactoring that understands code grammar, far safer than blind regex find-and-replace. |
| **Dependency Graph Analyzer & Import Boundary** | Static tools that map which files import which and block forbidden crossings (such as `electron-renderer/` importing from `electron-main/`). |
| **Static Analysis & Lint Diagnostics** | Automated checks that run before code ever executes. Lint diagnostics stay silent when code is clean and emit targeted fix pointers only when a rule breaks. |
| **CDP (Chrome DevTools Protocol)** | A control interface that lets scripts or agents click UI elements, inspect the page, and capture screenshots of a running Electron/Chromium app. |
| **Feature Map** | A user-facing site map linking UI features to user journeys and the exact screenshot or test proof expected to verify them. |
| **TLA+ (Model Checking)** | A formal specification language that exhaustively explores reachable states to check whether concurrency or notification invariants can ever be violated. |
| **Lean / Coq (Proof Assistants)** | Software that verifies every logical step of a mathematical proof about an algorithm (for example, proving a virtualizer never flickers). |
| **Z3 (SMT Solver)** | An automated theorem prover (SMT = Satisfiability Modulo Theories) that checks whether logical constraints over code or inputs have any counterexample. |
| **Bombadil** | An open-source property-based UI fuzzing tool (`antithesishq/bombadil`) that exercises UI flows randomly while asserting invariants always hold. |
| **Statechart** | A visual map of every user-visible state and allowed transition in a feature, making it easy to verify recordings against intended behavior. |
| **Deterministic Simulation Testing (DST)** | Running a complex system inside a controlled, reproducible simulator (popularized by FoundationDB and Antithesis) so rare bugs can be replayed identically. |
| **Hermetic / Reproducible Build** | A build sealed off from host-machine quirks so identical inputs always produce identical outputs. |
| **Mutation Testing** | Deliberately injecting tiny bugs into code to confirm your test suite actually catches them — like testing smoke alarms with fake smoke. |
| **Canary Release & RUM (Real User Monitoring)** | Rolling a release out to a tiny slice of users first while tracking live telemetry to catch regressions early. |
| **Inner Loop vs. Outer Loop** | The **inner loop** is a single edit → verify → fix cycle; the **outer loop** consists of automated triggers (releases, tickets, alerts) that launch agents to run inner loops. |
| **`pstack` ("poteto stack")** | Lauren Tan's open-source Cursor plugin collecting her engineering skills and playbooks. |

---

## Closing Takeaway

Lauren Tan's core conclusion cuts straight through AI-agent hype: ***"the secret to a great 'software factory' turns out to be actually doing software engineering."*** Faster models do not replace architecture, type systems, lint rules, or formal verification — they multiply the payoff of having them.

<p class="mfig-source-note"><span class="mfig-source-label">ALL PRIMARY &amp; REFERENCED SOURCES</span> <a href="https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI</a> · <a href="https://www.youtube.com/watch?v=O_zcc6Xl12g" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine)</a> · <a href="https://x.com/poteto/status/2130046873268334977" target="_blank" rel="noopener noreferrer">Lauren Tan (@poteto) on X: The 7-layer checklist beyond 'software factory'</a> · <a href="https://github.com/cursor/plugins/tree/main/pstack" target="_blank" rel="noopener noreferrer">cursor/plugins/tree/main/pstack</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/poteto-mode/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/statechart/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/statechart/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/no-comments/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/no-comments/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/create-verification-skill/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/create-formal-verification-skill/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/create-formal-verification-skill/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/principle-encode-lessons-in-structure/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/principle-encode-lessons-in-structure/SKILL.md</a> · <a href="https://github.com/antithesishq/bombadil" target="_blank" rel="noopener noreferrer">antithesishq/bombadil</a> · <a href="https://xiaohu.ai/en/article/lauren-tan-all-code-is-slop/" target="_blank" rel="noopener noreferrer">SpaceXSI's Lauren Tan (poteto): 11,000 PRs a Month, 0.5% Revert Rate, and 7 Layers of Deterministic Engineering</a></p>
