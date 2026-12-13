---
title: "Multi-LLM Systems Exhibit Robust Semantic Collapse: Why Multi-Agent Loops Expand Vocabulary While Meaning Contracts"
description: "A deep dive into arXiv:2605.17193: how inference-only multi-LLM loops expand cumulative vocabulary up to 36x while semantic diversity plateaus at 0.192 cosine distance, resisting 13 interventions."
pubDate: 2026-12-03T15:53:50+01:00
category: "AI Research"
tags: ["Multi-Agent", "LLM", "Semantic Collapse", "Paper Review", "AI Systems"]
keywords: ["Multi-LLM Systems", "Semantic Collapse", "Multi-Agent Systems", "Lexical-Semantic Decoupling", "AI Research", "Agentic AI", "LLM Evaluation", "Cosine Distance", "AI Engineer", "AI Safety"]
featured: false
author: "Alex Trinity"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Multi-LLM Semantic Collapse editorial cover showing expanding lexical rings vs. contracting semantic orbit"
---

When engineers wire multiple large language models into a multi-agent loop—debating ideas, reviewing drafts, or collaborating in a shared workspace—the output looks lively. Turn after turn, agents coin fresh metaphors, adopt new adjectives, and expand their cumulative vocabulary. Yet if you read past the surface wording, a troubling pattern emerges: **the underlying ideas stop moving.**

<p class="mfig-source-note"><strong>Primary Paper &amp; Code:</strong> <a href="https://arxiv.org/abs/2605.17193" target="_blank" rel="noopener noreferrer">Multi-LLM Systems Exhibit Robust Semantic Collapse</a> (Weiyi Kong, Shiyang Lai, Jinghua Piao, and James Evans, arXiv:2605.17193) · <a href="https://arxiv.org/pdf/2605.17193" target="_blank" rel="noopener noreferrer">Official PDF</a> · <a href="https://github.com/TeerryKkkk/semantic-collapse-replication" target="_blank" rel="noopener noreferrer">Replication Repository</a></p>

In *Multi-LLM Systems Exhibit Robust Semantic Collapse*, Weiyi Kong, Shiyang Lai, Jinghua Piao, and James Evans formalize and stress-test this phenomenon across **10 models**, **1,000-round closed-loop simulations**, and **13 distinct interventions**. Their central finding is a sharp warning for multi-agent system designers: **semantic collapse occurs purely at inference time, without a single weight update.** Even as cumulative lexical diversity climbs monotonically, semantic diversity hits a hard ceiling early in the conversation and refuses to budge.

## The Architecture of Inference-Only Semantic Collapse

Most prior discussions of "model collapse" focus on *training*: feeding synthetic outputs back into pretraining or fine-tuning corpora until tail distributions vanish. Kong et al. isolate a much more immediate failure mode for production AI systems: **self-conditioning during inference**.

In their core experimental setup, three LLM agents interact in a **triadic closed loop** mediated by a routing-only referee, a short-term context buffer, and shared vector databases—with **zero weight updates**. Each agent's output in round *t* conditions the next-round prompts for itself and its peers.

<figure class="mfig-frame">
<img src="/images/multi-llm-semantic-collapse/collapse-mechanism.svg" alt="Three-column diagram of closed-loop multi-LLM semantic collapse: architecture with three agents and shared memory, mechanistic drivers of tail-token erosion and induction heads, and resulting lexical-semantic dissociation" loading="lazy" />
<figcaption>FIG 01 // Closed-loop multi-LLM semantic collapse mechanism: routing-only inference loops amplify high-probability head tokens via induction heads while eroding low-probability tail concepts, dissociating lexical growth from semantic diversity.</figcaption>
</figure>

Across 1,000-round runs, this setup reveals a striking **lexical-semantic dissociation**:

- **Cumulative lexical diversity** (the union of unique words produced up to round *t*) rises continuously toward thousands of unique tokens.
- **Within-run semantic diversity** (measured as `1 - cos(e_t, e_1)` in embedding space) rises briefly in early rounds and then **plateaus at `0.192` cosine distance**.
- **Vendi score** (an eigenvalue-based effective diversity metric) actually declines slightly over time (`Δ = -0.020`).
- **Early predictability:** The plateau is locked in so early that measurements at round **`r = 50`** predict the eventual 1,000-round equilibrium with **`MAE = 0.060`**.

<figure class="mfig-frame">
<img src="/images/multi-llm-semantic-collapse/fig1-lexical-semantic-dissociation.avif" alt="Figure 1 from arXiv:2605.17193 showing triadic simulation logs, UMAP semantic trajectories across 1,000 rounds, and cumulative lexical diversity rising while within-run and cross-run semantic diversity plateau" loading="lazy" />
<figcaption>FIG 02 // Lexical-semantic dissociation across 1,000 rounds (Kong et al., Fig. 1): UMAP projections of DeepSeek-V3 runs stall in tight semantic basins while cumulative lexical diversity climbs past 4,000–8,000 unique tokens and semantic diversity plateaus around 0.192.</figcaption>
</figure>

### How Humans Compare: The Reddit Baseline

Is this plateau just a natural property of long-running conversations? To check, the authors benchmarked the multi-LLM trajectories against a **Reddit human baseline** of multi-turn discussions. Human threads do not freeze into a `0.192` semantic orbit:

- **Within-run semantic diversity** increases by **`Δ = 0.140`** over extended human threads.
- **Vendi score** rises by **`Δ = 0.313`**, reflecting genuine conceptual branching rather than synonym cycling.

Humans introduce external lived context, shift frames, and challenge premises in ways that expand the semantic manifold. Closed-loop LLMs, by contrast, re-encode the same attractor state in ever-fresher phrasing.

## Interactive Explorer: Lexical Expansion vs. Semantic Plateau

Use the interactive simulator below to compare closed-loop LLM trajectories against the Reddit human baseline, inspect how temperature and memory interventions behave, and examine the mechanistic token-filtering and induction-head diagnostics from the paper.

<div id="msc-demo" data-lang="en"></div>
<script src="/js/semantic-collapse-demo.js" defer></script>

## Why 13 Interventions Fail to Break the Orbit

If semantic collapse is just a sampling artifact or a prompting quirk, standard engineering levers should fix it. Kong et al. tested **13 interventions**—spanning surface hyperparameters, memory retrieval, prompting strategies, model mixing, uncensored weights, activation steering, and reinforcement learning—and found that **none reliably restores genuine semantic expansion**.

### Surface Interventions: Temperature, Length, Memory, and Prompts

First, the authors tested four common inference-time knobs across models including **DeepSeek-V3**, **GPT-4-mini**, **GPT-5.6-Luna**, and **Phi-4**:

1. **Temperature (`T = 0, 0.5, 0.9, 1.2, 2.0`):** Cranking temperature to `T = 2.0` dramatically inflates surface vocabulary—expanding cumulative lexical diversity by **`36x`** in **GPT-4-mini** and **`21x`** in **Phi-4**. Yet semantic diversity **collapses even harder**, dropping from **`0.15 -> 0.02`** in GPT-4-mini and **`0.11 -> 0.03`** in Phi-4. Extreme sampling injects lexical noise and incoherent tokens without creating coherent new concepts.
2. **Max tokens (`200` vs. `1500`):** Longer turns give agents more room to elaborate, increasing lexical counts in models like Phi-4, but within-run and cross-run semantic diversity remain flat.
3. **Memory mode (`RegRAG` vs. `DivRAG`):** Switching from standard retrieval-augmented memory (`RegRAG`) to diversity-oriented retrieval (`DivRAG`) fails to break the plateau.
4. **Prompt forms (`Default`, `Persona`, `Topic(history)`, `Open-v2`):** Assigning distinct personas, injecting topic histories, or using open-ended prompt templates leaves semantic diversity statistically indistinguishable from baseline (**Bonferroni-adjusted `p > 0.05`** across tested interventions).

<figure class="mfig-frame">
<img src="/images/multi-llm-semantic-collapse/fig2-surface-interventions.avif" alt="Figure 2 from arXiv:2605.17193 comparing temperature, max tokens, memory mode, and prompt form interventions across DeepSeek-V3, GPT-4-mini, GPT-5.6-Luna, and Phi-4" loading="lazy" />
<figcaption>FIG 03 // Surface interventions (Kong et al., Fig. 2): raising temperature to 2.0 drives 36x and 21x lexical explosions while crushing semantic diversity; max tokens, DivRAG memory, and persona/open prompts fail to escape the semantic ceiling.</figcaption>
</figure>

### Deep Interventions: Heterogeneous Agents, Uncensored Models, Steering, and RL

What if the bottleneck is homogeneous weights, safety alignment, or lack of explicit exploration rewards? The authors pushed deeper:

- **Mixed-model triads:** Combining different model families in the same loop yields roughly the average of their individual behaviors rather than emergent semantic escape.
- **Uncensored models (`Cydonia-24B-V4.1` and `Noromaid-20B`):** Removing RLHF refusal/safety boundaries changes tone and cross-run variance for Noromaid-20B, but does not eliminate within-run semantic plateauing.
- **Activation steering:** Directly steering internal activations shifts lexical output downward without lifting within-run or cross-run semantic diversity above baseline.
- **GRPO reinforcement learning:** Training with Group Relative Policy Optimization (GRPO) to reward diversity produces high apparent divergence in embedding space—**only by generating degenerate, ungrammatical tokens** rather than meaningful conceptual exploration.
- **`N = 1` single-agent collapse:** Even when a **single agent (`N = 1`)** loops on its own outputs, the exact same collapse occurs. Multi-agent coordination overhead is not the culprit; **self-conditioning on generated context is**.

<figure class="mfig-frame">
<img src="/images/multi-llm-semantic-collapse/fig3-deep-interventions.avif" alt="Figure 3 from arXiv:2605.17193 showing mixed-model triads, uncensored models Cydonia-24B-V4.1 and Noromaid-20B, activation steering, and GRPO RL interventions" loading="lazy" />
<figcaption>FIG 04 // Deep interventions (Kong et al., Fig. 3): heterogeneous model mixing, uncensored weights, activation steering, and GRPO RL all fail to produce sustained, coherent semantic growth.</figcaption>
</figure>

## Inside the Mechanism: Why Loops Collapse

If neither surface prompting nor deep weight/activation tweaks solve the problem, what is actually happening inside the transformer during a multi-round loop? Kong et al. run four mechanistic diagnostics that pinpoint the root causes.

### 1. Sycophancy Is Not the Root Cause

A natural hypothesis is that RLHF-trained models agree too politely with each other, converging on consensus. When the authors apply **anti-sycophancy prompting**, agreement compliance drops by **`-58%`**, yet semantic collapse persists unchanged. Disagreement in tone does not stop agents from recycling the same semantic subspace.

### 2. Asymmetric Token Filtering: Tail Erosion vs. Head Survival

Tracking token survival across 200 rounds exposes a stark asymmetry:

- **Tail tokens** (the bottom 10% lowest-probability concepts) **decay rapidly**, losing most of their survival rate within the first 50 rounds and dropping below 0.2 by round 200.
- **Head tokens** (the top 10% highest-probability concepts) **persist near 1.0** throughout the entire run.

Each inference pass acts like a low-pass probability filter: rare, surprising ideas are smoothed away, while high-probability clichés survive and compound.

### 3. Induction Heads Amplify Context Echoes

Probing attention heads across layers reveals the circuit-level accomplice: **induction heads**. Across **`759` measured induction events**, induction heads exhibit a **`+3.920` logit margin**, **`61.1%` top-1 copy accuracy**, and overwhelming statistical significance (**`p = 4.523e-27`**).

Once a phrase or framing enters the shared context window, induction heads actively boost the probability of copying and extending that pattern on subsequent turns—locking the conversation into a self-reinforcing attractor.

### 4. Cultural-Axis Drift Without Losing Model Identity

Finally, projecting early vs. late outputs onto eight cultural and behavioral axes (such as *questioning vs. declarative*, *individualism vs. collectivism*, *egalitarian vs. hierarchical*, and *cooperation vs. competition*) shows systematic drift—for instance, models consistently shift toward more declarative framing over rounds. Crucially, however, **model identifiability remains high**: DeepSeek-V3, GPT-4-mini, Phi-4, and GPT-5.6-Luna still retain distinct signatures even after their semantic diversity has plateaued.

<figure class="mfig-frame">
<img src="/images/multi-llm-semantic-collapse/fig4-mechanistic-diagnostics.avif" alt="Figure 4 from arXiv:2605.17193 showing tail-token erosion vs head-token survival, attention layer induction-head heatmap, and late-minus-early cultural axis projection shifts" loading="lazy" />
<figcaption>FIG 05 // Mechanistic diagnostics (Kong et al., Fig. 4): tail tokens erode while head tokens survive near 1.0 (a), induction heads drive pattern copying across layers (b), and models drift along cultural axes while preserving distinct identities (c).</figcaption>
</figure>

## Practical Takeaways for Multi-Agent Engineering

For teams building multi-agent research pipelines, synthetic data generators, or autonomous critique loops, *Multi-LLM Systems Exhibit Robust Semantic Collapse* offers four concrete design lessons:

1. **Stop equating word count or vocabulary growth with idea diversity.** A multi-agent brainstorm that produces 5,000 unique tokens over 200 turns can still be trapped in a `0.192` cosine-distance orbit. Track **semantic embedding diversity** and **Vendi score**, not just lexical uniqueness.
2. **Do not rely on temperature, persona prompts, or `DivRAG` to cure stagnation.** Cranking temperature to `2.0` gives a `36x` illusion of novelty while destroying semantic coherence. Persona prompts and diversity-weighted retrieval do not overcome self-conditioning.
3. **Measure early—by round 50, the trajectory is already visible.** Because `r = 50` predicts the 1,000-round equilibrium with `MAE = 0.060`, long-horizon agent loops can be audited early and terminated or re-seeded before wasting tokens.
4. **Break the closed loop with exogenous grounding.** Because even `N = 1` loops collapse via head-token filtering and induction-head amplification, genuine conceptual expansion requires **external information injection**: fresh retrieval from live corpora, tool-execution feedback from real environments, or structured human-in-the-loop perturbations.

<p class="mfig-source-note"><strong>Canonical Sources &amp; Identifiers:</strong> <a href="https://arxiv.org/abs/2605.17193" target="_blank" rel="noopener noreferrer">arXiv Abstract (arXiv:2605.17193)</a> · <a href="https://arxiv.org/pdf/2605.17193" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://doi.org/10.48550/arXiv.2605.17193" target="_blank" rel="noopener noreferrer">arXiv DOI (10.48550/arXiv.2605.17193)</a> · <a href="https://github.com/TeerryKkkk/semantic-collapse-replication" target="_blank" rel="noopener noreferrer">GitHub Replication Code</a> · <a href="https://doi.org/10.5281/zenodo.23374539" target="_blank" rel="noopener noreferrer">Zenodo Dataset (10.5281/zenodo.23374539)</a></p>
