---
title: "When Spec-Driven Development Pays Off: Empirical Evidence on Recall, Attribution, and Governance"
description: "A deep dive into Nitin Garg's InfoQ empirical study on Spec-Driven Development (SDD): why specs do not boost bug recall but lift attribution from 0% to 81%, add +21.7 minutes per review, and when Chain-of-Thought (CoT) makes them unnecessary."
pubDate: 2026-12-26T13:30:00+01:00
category: "Engineering"
tags: ["spec-driven-development", "ai-coding", "software-governance", "code-review", "llm-evaluation", "software-architecture"]
keywords: ["Spec-Driven Development", "SDD", "When Spec-Driven Development Pays off", "Nitin Garg", "InfoQ", "IEEE GAISS 2026", "AI-Generated Code Governance", "Behavioral Drift", "Recall vs Attribution", "Wilcoxon Signed-Rank Test", "Mann-Whitney U Test", "Chain-of-Thought", "CoT", "Second-Pass Confound", "SPEC.md", "RACI Matrix", "NIST AI RMF", "Software Invariants", "Code Review Automation", "AI Engineering"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official InfoQ editorial cover artwork for When Spec-Driven Development Pays off, examining governance and empirical outcomes for AI-generated code"
---

# When Spec-Driven Development Pays Off: Empirical Evidence on Recall, Attribution, and Governance

By 2026, AI coding assistants have stopped being a novelty and become everyday infrastructure. Teams are shipping a growing share of production code with large language models (LLMs, as tracked by [Faros AI](https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways)), yet confidence that the output is correct, secure, and faithful to intent has not risen at the same pace (highlighted by the [Veracode 2025 GenAI Code Security Report](https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/)). The engineering bottleneck has shifted from **code generation** to **code verification and governance**. In a September 2026 empirical InfoQ article, GEICO Staff Software Engineer [Nitin Garg](https://www.infoq.com/profile/Nitin-Garg/) tests whether **Spec-Driven Development (SDD)**—the practice of authoring an explicit, human-reviewed, versioned specification contract before asking a model to write code—actually solves that verification problem.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a> (Nitin Garg, InfoQ, Sep 10, 2026) · Companion background: <a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a> (InfoQ) · Conference venue: <a href="https://gaiss.info/" target="_blank" rel="noopener noreferrer">IEEE GAISS 2026</a></p>

What makes Garg's study—based on his paper *Specifications as Governance Artifacts: Human–AI Collaboration and Oversight for AI-Generated Code*, accepted at the **2026 IEEE Conference on Generative AI for Secure Systems (IEEE GAISS 2026)**—so refreshing is its refusal to repeat vendor slogans. Instead of claiming specs magically prevent bugs, the data draws a sharp line between **finding defects** and **governing accountability**, and honestly flags where the sample size is small or confounded.

## Why Governance Became the Bottleneck

In casual **vibe coding**—informal, chat-driven prompt-and-accept iteration—a developer asks a model for a feature, skims the diff, runs a few tests, and moves on. That works well for throwaway scripts and **greenfield** (brand-new) prototypes with low blast radius. In regulated, long-lived **brownfield** (existing, evolving) systems across finance, insurance, and healthcare, however, "we read the diff carefully" does not produce auditable evidence.

Three major regulatory frameworks cited in the article now pressure engineering organizations to prove oversight rather than merely assert it:

- **EU AI Act** (plain-text reference: Regulation (EU) 2024/1689): requires risk management, record-keeping, and meaningful human oversight for high-risk AI systems.
- **ISO/IEC 42001** (plain-text reference): mandates a documented AI management system with repeatable controls and audit trails.
- **NIST AI Risk Management Framework ([NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework))**: structures governance expectations around four core functions—*Govern, Map, Measure, and Manage*.

That regulatory backdrop explains why Garg frames SDD not as a prompt-engineering trick, but as a **lifecycle governance architecture**.

## The Three-Layer Specification Baseline & Five Control Points

Before a single line of code is generated, Garg's framework consolidates intent into a single **versioned Markdown baseline** spanning three layers:

1. **Specification (Business Requirements & Rules):** Plain-language guarantees such as *"A transfer must move funds between accounts atomically, apply at most once per idempotency key, and never create or destroy money."*
2. **High-Level Design (HLD):** System boundaries, components, and public interfaces—for example, placing `transfer(from_id, to_id, amount, idempotency_key)` on the `Bank` component (`TransferService`) while separating validation, transfers, and ordered audit history.
3. **Low-Level Design (LLD):** Concrete, testable method contracts expressed as **named invariants**—conditions that must always hold true regardless of execution path. Examples from the banking study include `transfer_idempotent`, `transfer_atomic_on_fail`, `transfer_moves_funds`, and `assets_conserved` (20 invariants in total across transfers, interest accrual, daily withdrawal limits, statements, and account lifecycle).

Three governance principles anchor the workflow: **govern the input before the output** (a reviewed spec is cheaper to fix than generated code), **make the baseline explicit and auditable** (one versioned artifact combines Spec, HLD, and LLD), and **keep a human in the loop for judgment, not volume** (automation flags divergence; a named human resolves it).

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/official-governance-loop.avif" width="1280" height="533" alt="Official InfoQ Figure 1 showing the iterative specification-driven governance loop for AI-generated code across authoring, review gate, guided generation, drift detection, and reconciliation" loading="lazy" />
<figcaption>FIG 01 // Official governance architecture (Source: Nitin Garg / InfoQ, <a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a>): a closed, five-control-point loop where design changes return to the review gate and code defects return to guided generation, making the audit trail a by-product of normal engineering.</figcaption>
</figure>

The loop operates through **five lifecycle control points**:

| # | Control Point | What Happens | Artifact Produced |
| :--- | :--- | :--- | :--- |
| 1 | **Specification authoring** | Write the Spec, HLD, and LLD before any code generation | Draft baseline |
| 2 | **Specification review gate** | Reviewers approve completeness, interfaces, constraints, and testability | Approved baseline (approver + timestamp) |
| 3 | **Guided generation** | The AI model generates code from the approved baseline | Generation record (baseline version + model) |
| 4 | **Drift detection** | Compare generated code against the baseline; flag any divergence | Drift log (divergence + violated clause) |
| 5 | **Reconciliation** | A named human resolves each drift by fixing code or updating design | Reconciliation record (what changed, who, why) |

To make "meaningful human oversight" operational rather than ceremonial, the workflow enforces a **RACI matrix** (Responsible, Accountable, Consulted, Informed) split: the AI model is **Responsible (R)** for generating code, but **never Accountable (A)**. Accountability always stays with a named human—the author who writes the spec, the reviewer who approves it, and the reconciler who resolves **behavioral drift** (silent divergence between what the code actually does and what the approved baseline requires).

## Study Design: A Within-Subject 2×2 Drift-Review Experiment

To test whether this baseline actually improves code review, Garg ran a controlled **within-subject, counterbalanced 2×2 design**—an experimental layout where every participant evaluates *both* experimental conditions across different systems in balanced order, canceling out individual reviewer skill and implementation difficulty.

- **System under study:** A multi-account banking service (small, regulated financial domain) with 11 public API operations (`open_account`, `deposit`, `withdraw`, `balance`, `transfer`, `history`, `set_daily_withdraw_limit`, `accrue_interest`, `statement`, `total_assets`, `close_account`).
- **Implementations & harness:** Two independent AI-generated implementations (**Service A** and **Service B**) written in **Java** and **Python**, paired with **JUnit** and **Mockito**.
- **Ground truth (Adjudicated Drift):** Established by line-by-line source inspection against the 20-invariant baseline—yielding **11 adjudicated drifts in Service A** and **10 in Service B**. Relying purely on executable unit tests would have missed real defects that reviewers caught.
- **Human reviewers:** `n = 5` engineers with **3–10 years of experience**, working alone without executing the code, without an AI assistant, and without web access.
- **Two conditions:**
  - **Baseline:** Reviewers received the approved Spec + HLD + LLD alongside the code.
  - **Code-only:** Reviewers received only the public API signature list (mirroring today's typical AI code review workflow).
- **Models used across generation & automated replication:** Anthropic **Claude Opus 4.8**, OpenAI **GPT-5.2**, **DeepSeek V4**, and Google **Gemini 3.1**.

Two key metrics separate defect-finding from governance:

- **Recall:** The fraction of real adjudicated drifts a reviewer successfully caught (`drifts found / total adjudicated drifts`).
- **Attribution:** The fraction of reported findings tied directly to a specific named invariant or clause in the baseline, rather than a vague suspicion that something looks off.

To evaluate the numbers without assuming normal distributions, the study relies on non-parametric tests implemented with the Python standard library: the **Wilcoxon signed-rank test** (for paired comparisons inside the small `n = 5` human cohort), the **Mann-Whitney U test** (for unpaired comparisons in the 90-review automated replication), and **Fleiss' kappa** (to quantify multi-rater agreement). In each comparison, the **p-value** measures how likely the observed difference would appear by chance if the two conditions were truly identical.

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/fig01-drift-review-study.svg" width="600" height="860" alt="Monochrome editorial comparison chart of the human drift-review study (n=5) and automated LLM replication (90 reviews) showing recall staying flat while attribution jumps from 0% to 81% for humans and 67% for LLMs" loading="lazy" />
<figcaption>FIG 02 // Empirical drift-review results (data from Nitin Garg, InfoQ 2026): across both human reviewers (n = 5, paired Wilcoxon) and 90 automated LLM reviews (Mann-Whitney U), adding a specification baseline leaves bug recall statistically flat while eliminating the 0% attribution collapse.</figcaption>
</figure>

## Finding 1: Recall Did Not Improve — Attribution Did

Here are the paired human review outcomes (**n = 5**, Wilcoxon signed-rank test):

| Measure | Baseline (Spec + Code) | Code-only | Difference (Δ) | p-value (`p`) |
| :--- | :---: | :---: | :---: | :---: |
| **Mean recall** | `0.525` | `0.518` | `+0.007` | `0.69` (not significant) |
| **Mean attribution rate** | `0.81` (81%) | `0.00` (0%) | `+0.81` (+81 pp) | `0.043` |
| **Mean drifts found** | `5.6` | `5.4` | `+0.2` | N/A |
| **Mean review time (min)** | `48.4` | `26.7` | `+21.7` (+81%) | `0.043` |
| **Mean confidence (1–5)** | `4.2` | `3.4` | `+0.8` | `0.068` (directional) |

The headline surprise is unmistakable: **a specification baseline did not make engineers better bug hunters.** Recall moved from `0.518` to `0.525`—essentially identical (`p = 0.69`). What *did* transform was **attribution**. Without a baseline, attribution collapsed to **`0.00` (0%)**: reviewers repeatedly hedged that they *"could not tell whether the behavior was intended."* With the baseline in hand, **81% of reported findings** pointed straight to a violated invariant (`p = 0.043`), and reviewer confidence rose from `3.4` to `4.2` (`p = 0.068`, directional).

That accountability comes with a steep, predictable bill: mean review time climbed from **`26.7 min`** to **`48.4 min`**, an extra **`+21.7 min` (+81%) per output** (`p = 0.043`), scaling with the number of invariants reviewers had to walk.

To test whether the attribution collapse was merely a human quirk, Garg ran a separate **automated-reviewer replication** across 3 models and **90 machine reviews** (evaluated with the Mann-Whitney U test):

| Measure | Baseline (Spec + Code) | Code-only | Difference (Δ) | p-value (`p`) |
| :--- | :---: | :---: | :---: | :---: |
| **Recall** | `0.376` | `0.377` | `−0.001` | `0.95` (not significant) |
| **Attribution rate** | `0.67` (67%) | `0.00` (0%) | `+0.67` (+67 pp) | `< 10⁻⁴` |

Because this is a distinct population, it serves as **convergent replication** rather than extra statistical power for the human sample. The structural lesson is stark: **LLM code-review tools without a governed baseline also drop to 0% attribution.** They can pre-screen diffs for likely bugs, but they cannot produce an accountability trail.

## Finding 2: Delivery Beats Presence — and Easy-Task Gains Are Often CoT in Disguise

On the generation side, Garg tested two widely repeated SDD claims: whether "spec then code" inside a single prompt works as well as a separate spec artifact, and whether spec-first prompting beats plain reasoning on simple coding tasks.

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/fig02-delivery-vs-cot-matrix.svg" width="600" height="830" alt="Monochrome editorial matrix comparing generation delivery modes (direct, inline spec prompt, staged SPEC.md) on the 20-invariant banking service versus direct, Chain-of-Thought, and spec-first prompting on 10 single-function families" loading="lazy" />
<figcaption>FIG 03 // Generation-side controls (data from Nitin Garg, InfoQ 2026): on the hard 20-invariant service, a fresh staged SPEC.md step lifted a weaker model from 23.8% to 45% (with the n = 4 second-pass confound explicitly noted). On easy single-function tasks, Chain-of-Thought (95%) matched or edged out spec-first prompting (92%).</figcaption>
</figure>

### Experiment A: Inline Prompt vs. Staged `SPEC.md` (Hard, 20-Invariant Service)

- **Direct generation (no spec, weaker model):** **`23.8%`** pass rate.
- **Inline single prompt ("write a spec, then code," weaker model):** **`23.8%`** pass rate—statistically indistinguishable from direct generation.
- **Staged artifact arm (author `SPEC.md`, then implement from it in a fresh generation step):** **`45%`** pass rate—nearly double (**`+~21 percentage points`**) while **halving** build and assembly failures.
- **Strong model on the same task:** already cleared most invariants and gained roughly **`+2 percentage points`** from spec discipline.

The author flags an essential **second-pass confound** here: a **confound** is a hidden variable that could explain the result instead of the treatment being tested. Because the staged arm invokes the model *twice* (once to draft `SPEC.md`, once to implement it), and the pilot sample is small (`n = 4`, **`p ≈ 0.18`**), the experiment cannot cleanly isolate how much of the jump came from the external artifact versus simply getting a second inference pass. Still, the fact that inline "spec then code" scored identically to direct generation (`23.8%`) is a practical warning against stuffing spec prose into one crowded prompt.

### Experiment B: Reasoning Control vs. Spec-First (10 Easy Single-Function Families)

Before celebrating spec-first prompting on everyday functions, Garg added a **Chain-of-Thought (CoT)** control—explicitly instructing the model to reason step by step about edge cases before writing code, with *no specification document* (building on Wei et al., [arXiv:2201.11903](https://arxiv.org/abs/2201.11903)):

| Prompt Strategy (2 Strong Assistants) | Pass Rate | Takeaway |
| :--- | :---: | :--- |
| **Direct** ("just write code") | `59%` | Baseline without upfront reasoning |
| **Chain-of-Thought (CoT)** ("reason about edge cases first, no spec") | `95%` | Captures nearly the entire accuracy jump |
| **Spec-first** | `92%` | Difference vs. CoT is **not significant** |

On simple single-function tasks, dramatic "spec-first" wins are mostly a **reasoning effect in disguise**. Asking a strong model to think through edge cases before coding delivers virtually the same pass rate (`95%` vs. `92%`) without paying the tax of authoring and maintaining a versioned baseline.

## Costs, Honest Evidence Limits, and When to Skip SDD

One of the strongest parts of Garg's InfoQ piece is its transparency about **what the pilot cannot prove**:

- **Small human sample (`n = 5`):** Across two banking services in one domain, the Wilcoxon signed-rank test bottoms out at `p = 0.043`. That confirms a *consistent direction*, not a tightly calibrated effect size.
- **Directional confidence lift:** The `+0.8` confidence gain (`p = 0.068`) did not cross the conventional `0.05` threshold.
- **Second-pass confound (`n = 4`, `p ≈ 0.18`):** The staged `SPEC.md` uplift is promising directional evidence, not a locked-in causal proof.
- **Synchronization tax (chief deployment barrier):** Writing Spec, HLD, and LLD once is manageable; keeping that baseline synchronized across a living brownfield repository as requirements shift is the hardest ongoing cost.
- **Recurring review tax (`+21.7 min` per output):** Walking every invariant manually takes 81% longer than skimming code alone, making **LLM pre-screening for drift triage** the highest-leverage automation target.

## Practical Targeting Rule & Five-Phase Adoption Path

If you adopt SDD everywhere—including quick scripts and simple refactors—you will burn engineering hours with nothing to show for it. Garg's targeting rule is clean and memorable: **specification governance pays off most on hard, multi-constraint work built by a capable-but-imperfect model, in regulated, high-stakes, long-lived systems where intent must survive over time and an audit trail is owed to a standard or regulator.**

For teams matching that profile, the article outlines a pragmatic five-phase rollout:

| Phase | Focus | Concrete Action | Observable Outcome |
| :--- | :--- | :--- | :--- |
| **1** | **Pick the corner** | Apply governance only to your highest-stakes, multi-constraint service | Effort spent where risk and complexity warrant it |
| **2** | **Stand up the gate** | Add a specification review gate (completeness, interfaces, constraints, testability) before generation | Ambiguities fixed on paper before becoming code defects |
| **3** | **Make the baseline explicit** | Approve and version Spec + HLD + LLD as one auditable baseline | Findings become attributable to named invariants |
| **4** | **Add drift detection** | Compare generated code against the baseline; route each flag to a named reconciler | A drift log and reconciliation record per build |
| **5** | **Automate the walk** | Introduce an LLM pre-screen to triage likely drifts before human review | The `48.4 min` review tax starts coming down |

For teams wanting to pair these empirical findings with the architectural foundations of executable specifications, read the companion InfoQ article [Spec Driven Development: When Architecture Becomes Executable](https://www.infoq.com/articles/spec-driven-development/) and browse the [InfoQ Spec-Driven Development topic hub](https://www.infoq.com/spec-driven-development/).

<p class="mfig-source-note"><strong>References &amp; Verified Primary Links:</strong> <a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a> (InfoQ) · <a href="https://www.infoq.com/profile/Nitin-Garg/" target="_blank" rel="noopener noreferrer">Nitin Garg Profile</a> (InfoQ) · <a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a> (InfoQ) · <a href="https://www.infoq.com/spec-driven-development/" target="_blank" rel="noopener noreferrer">InfoQ Spec-Driven Development Topic</a> · <a href="https://gaiss.info/" target="_blank" rel="noopener noreferrer">IEEE GAISS 2026</a> · <a href="https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways" target="_blank" rel="noopener noreferrer">Faros AI: AI Acceleration Whiplash</a> · <a href="https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/" target="_blank" rel="noopener noreferrer">Veracode 2025 GenAI Code Security Report</a> · <a href="https://www.nist.gov/itl/ai-risk-management-framework" target="_blank" rel="noopener noreferrer">NIST AI Risk Management Framework (AI RMF)</a> · <a href="https://arxiv.org/abs/2201.11903" target="_blank" rel="noopener noreferrer">Chain-of-Thought Prompting Elicits Reasoning in Large Language Models</a> (Wei et al., arXiv:2201.11903). Regulatory frameworks mentioned in text: EU AI Act (Regulation (EU) 2024/1689) and ISO/IEC 42001.</p>
