---
title: "Looped Transformers: Thinking Twice with the Same Weights"
description: "A deep dive into David Louapre's Hugging Face Space on looped transformers—comparing Thinking Machines' Inkling 2 Mini and Z.ai's GLM-5.4, and unpacking controlled experiments on pointer jumping, the 2 bits/parameter knowledge wall, variable-loop generalization, and gated state stability."
pubDate: 2026-12-03T22:12:15+01:00
category: "AI Research"
tags: ["LLM", "Looped Transformers", "Test-Time Compute", "Reasoning", "Architecture", "Mechanistic Interpretability"]
keywords: ["Looped Transformers", "Test-Time Compute", "Weight Sharing", "Inkling 2 Mini", "GLM-5.4", "Pointer Jumping", "Transformer Architecture", "AI Research", "LLM Reasoning", "ML Engineer"]
featured: false
author: "Alex Trinity"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating a looped transformer: prelude layer feeding a recurrent core block with gated state carry and a coda readout layer"
---

When Thinking Machines released **Inkling 2 Mini** and Z.ai shipped **GLM-5.4** in the same week, both models shared an architectural twist that sounds almost like a bug at first glance: for every token they process, they execute a block of middle layers *multiple times in a row* using the exact same weights. Re-running existing parameters adds zero storage capacity, yet multi-step reasoning scores jump dramatically. Why does a second or third pass compute something the first pass could not—and where does the magic stop?

<p class="mfig-source-note"><strong>Primary Source &amp; Interactive Space:</strong> <a href="https://huggingface.co/spaces/dlouapre/looped-transformers" target="_blank" rel="noopener noreferrer">Looped Transformers: Thinking twice with the same weights</a> by David Louapre (Hugging Face Spaces, Nov 25, 2026) · <a href="https://dlouapre-looped-transformers.hf.space/" target="_blank" rel="noopener noreferrer">Launch Live Interactive Space</a></p>

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-banner.avif" alt="Hero banner of a 6-layer looped transformer showing progressive left-to-right token darkening across recurrent passes" loading="eager" />
<figcaption>Hero Banner // Progressive token-state refinement in a 6-layer looped transformer (from David Louapre's Space: Looped Transformers: Thinking twice with the same weights).</figcaption>
</figure>

In *Looped Transformers: Thinking twice with the same weights*, David Louapre pairs an architectural breakdown of **Inkling 2 Mini** and **GLM-5.4** with a clean, reproducible suite of `0.6M–2.0M`-parameter experiments (`loopexp.py`, trained in 3–30 minutes on a single A10G GPU). By stripping away billion-parameter noise, his experiments isolate the exact trade-off behind weight-tied recurrence: **looping buys sequential reasoning depth without adding parameters, but it cannot buy a single extra bit of memorized knowledge.**

## Untying Size from Depth: Prelude, Core, and Coda

In a vanilla transformer, **size** (stored parameters) and **depth** (sequential computation steps per token) are locked together. Each token enters as a vector in the *residual stream*, and every layer reads that stream, computes an attention + MLP update, and adds it back. Want 40 sequential updates? You must store 40 distinct layers of weights.

A **looped transformer** breaks this coupling by splitting the network into three functional zones:

- **Prelude:** Early layers that run *once* to translate raw token embeddings into an internal conceptual representation.
- **Core:** A middle block of layers executed *multiple passes* with shared weights, feeding each pass's output back into its input.
- **Coda:** Final layers that run *once* to project the refined internal state back into next-token logits.

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig1-architectures.avif" alt="Comparison of a standard 6-layer transformer where each layer runs once versus a 6-layer looped transformer where prelude layer 1 and coda layer 6 run once while core layers 2-5 loop multiple times" loading="lazy" />
<figcaption>FIG 01 // Standard vs. looped transformer topology (Louapre, 2026): prelude (layer 1) and coda (layer 6) handle token-to-concept translation once, while the shared-weight core (layers 2–5) iterates multiple times.</figcaption>
</figure>

As Thinking Machines notes in the Inkling 2 Mini release, token-to-concept translation only needs to happen once at the boundaries, whereas abstract reasoning benefits from repeated rounds in the middle. Weight-sharing itself has deep roots—from **Universal Transformers** (Dehghani et al., 2018) and **ALBERT** (Lan et al., 2019), through theoretical proofs that looped transformers can emulate programmable computers (Giannou et al., 2023) and match deeper models on reasoning (Saunshi et al., 2025), to 2025's **Huginn** (3.5B, prelude/core/coda with test-time loop selection) and ByteDance's **Ouro** (looped pretraining at multi-trillion-token scale). Two industry pressures converged to bring it into production: reasoning demands sequential steps more than raw parameter storage, and local/edge deployment is bottlenecked by **RAM**, where extra compute on already-resident weights is cheap.

## Production Case Studies: Inkling 2 Mini vs. GLM-5.4

Although both **Inkling 2 Mini** and **GLM-5.4** loop their middle layers, they sit at opposite ends of the parameter scale and solve state stability in distinct ways.

| Architectural Dimension | Inkling 2 Mini (Thinking Machines) | GLM-5.4 (Z.ai) |
|---|---|---|
| **Total Size** | `26.4B` parameters (MoE, `8/128` experts per token; `~20 GB` checkpoint) | `~750B` parameters |
| **Looped Core** | Middle `12` of `24` layers (`4` blocks of `6`: `1` prelude, `2` core, `1` coda) | `28` layers of the pretrained GLM-5 base |
| **Passes & Effective Depth** | `3` passes (`48` layer applications from `24` stored layers); `1–5` in research variant | `2` passes |
| **Active Compute** | `3.4B` active on pass 1 + `~1B` per extra pass (`5.4B`-active equivalent at 3 passes) | `~10%` extra training compute in 30B controlled test |
| **Inter-Pass Connection** | Every pass restarts from prelude output + gated "message" from previous pass | Per-token, per-pass learned gate on the state update |
| **Training Strategy** | Looping introduced partway through training (gate initialized closed) | Continued training / conversion from pretrained non-looped GLM-5 |
| **Attention KV Cache** | Separate KV cache per layer application (`48` caches total) | Pass 2 reuses Pass 1's selected cache + sparse indices + short sliding window |

Three engineering details stand out across the two designs:

1. **Why Inkling's middle-layer choice matters:** Looping the middle `12` layers beat looping the last `12` on **27 out of 28** evaluations. Compared with a non-looped sibling, the non-looped model cost **7.5% less compute to train**, but required **140% more inference compute** to match Inkling's loss on long agentic traces. Thinking Machines also released [TML-d24-varloop-research](https://huggingface.co/thinkingmachines/TML-d24-varloop-research), trained with `1` to `5` random passes so users can dial test-time compute at load time.
2. **Why GLM-5.4 was converted rather than trained from scratch:** Z.ai reports that *"looped models trained from scratch still lag behind unshared models under the same pre-training compute budget."* Converting pretrained GLM-5 via continued training avoids that pretraining penalty, while a **per-token, per-pass gate** prevents *"activation norms [from] blow[ing] up across iterations"* when an unlooped network is suddenly fed its own outputs. After training, Pass 1 writes cautiously (small gate values) and Pass 2 opens wide—with harder tokens receiving larger first-pass updates.
3. **KV-cache economics:** Inkling 2 Mini stores a distinct KV cache for every one of its `48` layer applications, so attention memory still scales with passes. GLM-5.4 sidesteps most of that overhead by reusing Pass 1's sparse-attention indices and KV cache, adding only a short sliding window for Pass 2.

<figure class="mfig-frame">
<img src="/images/looped-transformers/looped-architecture-flow.svg" alt="Monochrome architectural diagram comparing Inkling 2 Mini prelude-core-coda message gating with GLM-5.4 per-token per-pass gated update and KV cache reuse" loading="lazy" />
<figcaption>FIG 02 // Architectural synthesis: Inkling 2 Mini restarts each core pass from the prelude with a gated inter-pass message, whereas GLM-5.4 converts a pretrained backbone using per-token, per-pass update gates and KV-cache reuse.</figcaption>
</figure>

## Toy Experiments That Isolate the Mechanism

To test these claims without a billion-parameter cluster, Louapre designed a synthetic **graph chain-following task** over `N = 64` node symbols:

- An input consists of `49` directed edges (`a → b`, each encoded as a single token) arranged in **random order** with **no positional embeddings**, forming ~15 disjoint chains, followed by a single `query` node token.
- The model must predict the **final node** of the query's chain—meaning zero memorization is required, and the **number of hops** acts as an exact, tunable reasoning-depth knob.
- Every tiny model uses `D = 128`, `4` attention heads, `1` prelude layer, `1` coda layer, and a core in between (`0.6M–2.0M` parameters), trained with a progressive chain-length **curriculum** (because training directly on long chains fails completely).

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig2-task-model.avif" alt="Illustration of the 64-node graph chain-following task on the left and looped versus deep model topologies on the right" loading="lazy" />
<figcaption>FIG 03 // The 64-node unordered chain-following benchmark and model comparison (Louapre, 2026): all edges arrive as an unordered set; the model must trace from the query node to the terminal node of its chain.</figcaption>
</figure>

### 1. Reasoning Depth: Applied Layers Beat Stored Layers

Louapre first trained two families on chains of up to `48` hops, both applying `L = 3` to `6` total layers per token (including prelude and coda):

- **Looped family:** A single core layer repeated `1` to `4` times—parameter count stays **frozen at `0.63M`**.
- **Deep family:** `1` to `4` distinct core layers run once—parameters grow from **`0.63M` to `1.22M`**.

If attention merely walked one edge per layer, `6` layers could solve at most `6` hops. Instead, attention enables **pointer jumping** (doubling): every edge `a → b` queries `b` in parallel, so after one layer every node knows its 2-hop neighbor, then 4-hop, 8-hop, and so on. In theory, `L` applied layers can reach **$2^L - 1$ hops**: `7` at `L = 3`, `15` at `L = 4`, `31` at `L = 5`, and `63` at `L = 6`.

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig3-law-accuracy.avif" alt="Accuracy versus number of hops for looped and deep models applying 3 to 6 layers, with dotted vertical lines at 2^L minus 1" loading="lazy" />
<figcaption>FIG 04 // Accuracy vs. chain length across L = 3..6 applied layers (Louapre, 2026): both looped (left) and deep (right) families track the 2^L − 1 pointer-doubling bound. The apparent recovery on very long chains is an elimination artifact because fewer distractor chains remain.</figcaption>
</figure>

Across two training runs, `L = 3` hits exactly `7` hops and collapses; `L = 4` reaches `14–15` hops (deep) vs. `10–11` (looped); `L = 5` reaches `16–19` (looped) vs. `15` (deep); and `L = 6` solves **every chain up to `48` hops** in both families. Plotting the longest chain solved (at `>= 90%` accuracy) against applied layers vs. stored parameters makes the takeaway unmistakable:

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig4-law-summary.avif" alt="Summary plot showing longest chain solved versus layers applied on the left and versus stored parameters on the right" loading="lazy" />
<figcaption>FIG 05 // Longest chain solved (>= 90% accuracy) vs. applied layers (left) and stored parameters (right) (Louapre, 2026): looped models scale from 7 to 48 hops at a fixed 0.63M parameters.</figcaption>
</figure>

**For multi-step reasoning, what matters is how many layers are applied, not how many are stored.**

### 2. Fact Memorization: The `2 bits/parameter` Wall

What about factual knowledge that *isn't* in the context? Louapre trained three `2`-layer-core models on a table of **`1,000,000` random facts** (mapping a 4-symbol subject to 1 of `64` answers, worth `6` bits per fact, with zero generalizable pattern):

- **`shallow`:** `1` pass (`4` layers applied, `0.83M` params) → **`299,000` facts** (`2.17` bits/param)
- **`looped`:** `4` passes (`10` layers applied, `0.83M` params) → **`294,000` facts** (`2.13` bits/param)
- **`deep`:** `8` distinct core layers (`10` layers applied, `2.0M` params) → **`662,000` facts** (`1.97` bits/param)

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig5-facts.avif" alt="Bar chart of memorized random facts across shallow (299k), looped (294k), and deep (662k) models with 2 bits per parameter tick marks" loading="lazy" />
<figcaption>FIG 06 // Random-fact memorization capacity (Louapre, 2026): looping 4 times (10 applied layers) adds zero capacity over a single pass, and all three architectures obey the ~2 bits/parameter law of Allen-Zhu &amp; Li (2024).</figcaption>
</figure>

Applying `2.5×` more layers via looping adds **zero** factual capacity. Every model obeys the `~2 bits/parameter` ceiling measured by Allen-Zhu & Li (2024): **knowledge lives in weights, and extra passes do not create weights.**

### 3. Variable-Loop Generalization & Watching Pointer Jumping Live

Next, mirroring `TML-d24-varloop-research`, Louapre trained a `2`-layer-core model with a **random number of passes (`1` to `6`)** per training step on chains of **at most `16` hops**, then tested it on chains up to `48` hops with `1` to `16` passes.

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig6-varloop-accuracy.avif" alt="Accuracy versus hops for the variable-loop model across 1 to 16 test-time passes compared against a fixed 4-pass baseline" loading="lazy" />
<figcaption>FIG 07 // Variable-loop length generalization (Louapre, 2026): trained only up to 16 hops and 1–6 passes, the model reaches 36 hops at 6 passes and 38 hops at 7 passes, far outperforming a fixed 4-pass model (18 hops vs. 29 hops at 4 passes).</figcaption>
</figure>

Two results stand out:
1. **Out-of-distribution length generalization:** Reach climbs from `7` hops (`1` pass) to `16` (`2` passes), `24` (`3` passes), `36` (`6` passes), and **`38` hops (`7` passes)**—more than double the `16`-hop training ceiling. Beyond `7` passes, reach plateaus or slips (`31` hops at `10` passes, `25` at `16` in run 1; flat `~30` in run 2).
2. **Randomness teaches an iterable procedure:** At `4` passes, a baseline *always* trained with `4` passes uses identical compute yet collapses at **`18` hops**, whereas the variable-loop model reaches **`29` hops**.

Because the variable-loop model can be read out after *any* pass, we can inspect the probability it assigns to each node along a chain after passes `1, 2, 3, ...`:

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig7-inside-loop.avif" alt="Probability heatmap across passes 1 to 10 on 16-hop, 24-hop, and 32-hop chains showing intermediate probability peaks jumping from 8 to 16 to 24 to 32 hops" loading="lazy" />
<figcaption>FIG 08 // Inside the loop (Louapre, 2026): reading intermediate logits after each pass reveals learned pointer jumping—concentrating on hop 8 after pass 1, hop 16 after pass 2, hop 24 after pass 3, and hop 32 after pass 4.</figcaption>
</figure>

Without ever being supervised on intermediate steps, the network discovers **pointer jumping**—and once it lands on the terminal node, that endpoint acts as a natural fixed point.

### 4. Keeping the Loop Stable: `plain`, `inject`, and `gated`

Finally, Louapre tested three inter-pass carry mechanisms, all trained with `1–6` random passes:

- **`plain`:** `x_t = h_{t-1}` (output of pass `t` feeds directly into pass `t+1`).
- **`inject`:** `x_t = h_{t-1} + e` (prelude output `e` re-added every pass, as in Inkling 2 Mini).
- **`gated`:** `c_t = core(h_{t-1} + e)`, `h_t = h_{t-1} + g_t * (c_t - h_{t-1})` with a shared per-token scalar gate `g_t` (a simplified, pass-shared version of GLM-5.4's gate).

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig8-carry-variants.avif" alt="Three-panel comparison of plain, inject, and gated carry variants showing reach vs passes, query-token state norm growth, and learned gate values g_t closing later for longer chains" loading="lazy" />
<figcaption>FIG 09 // State stability across carry variants (Louapre, 2026): ungated variants suffer linear norm blow-up (~50 per pass, reaching 17–27× initial norm at pass 16), whereas the gated variant caps norm growth and spontaneously learns adaptive computation—closing g_t below 0.1 at pass 3 (4 hops), pass 4 (8 hops), and pass 6 (16+ hops).</figcaption>
</figure>

Without a gate, the query token's internal norm grows by **`~50` per pass** once the answer is found, inflating **`17–27×`** by pass 16—reproducing GLM-5.4's activation blow-up in under a million parameters. With the learned gate `g_t`, norm stays flat and reach holds steady (`26–28` hops across passes `5–16`, vs. `38` peak for `inject`). Most remarkably, `g_t` **spontaneously learns adaptive computation**: it stays open while tracing and drops below `0.1` at **pass 3** for 4-hop chains, **pass 4** for 8-hop chains, and **pass 6** for 16+ hop chains. (Louapre also notes an important caveat: initializing an Inkling-style gate *fully closed* on a tiny `2,000`-step budget left it stuck at `~0.06`, effectively ignoring extra passes.)

## Interactive Lab: Explore Variable-Loop Reach, Norms, and Gates

Use the simulator below—backed by the exact empirical measurements from Louapre's `varloop.json` runs—to compare `gated`, `inject`, and `plain` carry mechanisms, scrub across test-time passes `1..16`, and inspect pointer-jumping heatmaps and learned gate closure across chain lengths.

<section id="lt-demo" class="lt-demo" data-lang="en" aria-label="Looped Transformer Interactive Simulator"></section>
<script defer src="/js/looped-transformers-demo.js"></script>

## How the Tiny Laws Map to Frontier Benchmarks

Comparing Louapre's `1M`-parameter findings against Thinking Machines' `TML-d24-varloop-research` model card and Z.ai's GLM-5.4 report shows a remarkably tight alignment:

1. **Multi-step reasoning surges with passes:** On `TML-d24-varloop-research`, scaling from `1` to `3` passes lifts **GraphWalks** from **`5.7` → `52.1`**, **BrowseComp** from **`29.4` → `65.7`**, and **Humanity's Last Exam** from **`10.5` → `24.9`**.
2. **Factual recall barely budges:** On **SimpleQA Verified**, the exact same `1` → `3` pass sweep moves from **`6.3` → `7.3`**—confirming that loops cannot substitute for stored parameters.
3. **Returns saturate past the training horizon:** Post-trained with `3` passes (and pretrained up to `5`), `TML-d24-varloop-research` plateaus on Humanity's Last Exam at **`24.9` → `25.4` → `25.9`** across passes `3, 4, 5`, mirroring the tiny model's saturation past `6–7` passes.
4. **Latent thinking shortens written CoT:** One frontier effect absent from single-token toy models is token compression: on **GPQA**, Inkling's variable-loop model drops from **`3,703` → `1,731`** reasoning tokens (`1` → `3` passes), and **GLM-5.4** outputs are **`10–14%` shorter**.

At equal training compute, there is still no free lunch: an unshared deep model matches chain-following and stores more facts. Looping wins specifically when **memory is the bottleneck**—trading extra FLOPs on weights already in RAM for deeper sequential reasoning. Four open questions remain for the next wave of looped architectures: per-token adaptive stopping at scale, chain-of-thought monitorability when reasoning moves into latent loops, why from-scratch looped pretraining lags at equal compute, and how loop returns scale with model size.

<p class="mfig-source-note"><strong>Canonical Primary Sources:</strong> <a href="https://huggingface.co/spaces/dlouapre/looped-transformers" target="_blank" rel="noopener noreferrer">Looped Transformers: Thinking twice with the same weights (Hugging Face Space)</a> · <a href="https://dlouapre-looped-transformers.hf.space/" target="_blank" rel="noopener noreferrer">Live Interactive Space</a> · <a href="https://thinkingmachines.ai/news/inkling-2-mini/" target="_blank" rel="noopener noreferrer">Thinking Machines: Inkling 2 Mini</a> · <a href="https://huggingface.co/thinkingmachines/TML-d24-varloop-research" target="_blank" rel="noopener noreferrer">TML-d24-varloop-research Model Card</a> · <a href="https://docs.z.ai/guides/llm/glm-5.4" target="_blank" rel="noopener noreferrer">Z.ai: GLM-5.4 Documentation</a> · <a href="https://arxiv.org/abs/1807.03819" target="_blank" rel="noopener noreferrer">Universal Transformers (arXiv:1807.03819)</a> · <a href="https://arxiv.org/abs/1909.11942" target="_blank" rel="noopener noreferrer">ALBERT (arXiv:1909.11942)</a> · <a href="https://arxiv.org/abs/2301.13196" target="_blank" rel="noopener noreferrer">Giannou et al. — Looped Transformers as Programmable Computers (arXiv:2301.13196)</a> · <a href="https://arxiv.org/abs/2502.17416" target="_blank" rel="noopener noreferrer">Saunshi et al. — Reasoning with Latent Thoughts (arXiv:2502.17416)</a> · <a href="https://arxiv.org/abs/2502.05171" target="_blank" rel="noopener noreferrer">Huginn (arXiv:2502.05171)</a> · <a href="https://arxiv.org/abs/2510.25741" target="_blank" rel="noopener noreferrer">Ouro (arXiv:2510.25741)</a> · <a href="https://arxiv.org/abs/2404.05405" target="_blank" rel="noopener noreferrer">Allen-Zhu &amp; Li — Physics of Language Models: Part 3.3 (arXiv:2404.05405)</a></p>
