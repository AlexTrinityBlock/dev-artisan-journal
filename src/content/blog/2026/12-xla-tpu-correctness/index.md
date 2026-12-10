---
title: "How Google Catches Silent AI Compiler Bugs: Inside 'XLA from the Trenches'"
description: "An accessible deep dive into Google's paper 'XLA from the Trenches: Correctness on TPU Workloads at Scale' (arXiv:2611.00624)—how hybrid fuzzing, autotuning piggybacks, AI agent swarms, and non-intrusive register stepping resolved 142+ silent TPU compiler bugs."
pubDate: 2026-12-10
category: "AI Systems"
tags: ["ai-systems", "xla", "tpu", "compilers", "fuzzing", "ai-agents"]
featured: false
author: "Alex Trinity"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for XLA from the Trenches: Correctness on TPU Workloads at Scale, illustrating how Google catches silent numerical compiler bugs on TPUs"
---

# How Google Catches Silent AI Compiler Bugs: Inside "XLA from the Trenches"

Imagine a master chef trying to cook a hundred-course banquet in record time. Instead of walking back to the walk-in freezer after every single chop, stir, and sear, the chef piles ten ingredients onto a fast prep counter and cooks them all in one wok. That shortcut makes dinner service blazingly fast—until a tiny mistake in step four accidentally swaps sugar for salt. The dish still looks completely normal, no smoke alarm rings, and the mistake only shows up when guests take a bite.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://arxiv.org/abs/2611.00624" target="_blank" rel="noopener noreferrer">XLA from the Trenches: Correctness on TPU Workloads at Scale</a> (Ignacio Cano, Amir Saadat, Eli Bendersky, et al. — Google, arXiv:2611.00624, Oct 31, 2026) · <a href="https://arxiv.org/html/2611.00624v1" target="_blank" rel="noopener noreferrer">arXiv HTML Version</a></p>

That is the exact dilemma behind modern AI accelerators. When you train a frontier model or run live inference on Google's Tensor Processing Units (TPUs), your Python/JAX code does not run directly on silicon. It passes through **XLA:TPU**, a domain-specific compiler that translates high-level math into ultra-tight machine instructions. In an October 2026 paper, Google engineers Ignacio Cano, Amir Saadat, Eli Bendersky, and colleagues pull back the curtain on how they verify XLA:TPU at datacenter scale—uncovering and resolving **over 142 compiler bugs** (with **103 more under review**).

## The Compiler Kitchen: Why Speed Creates Silent Bugs

To understand why AI compiler bugs are so hard to catch, it helps to picture how a TPU moves data:

1. **The Warehouse (`HBM`):** Off-chip High Bandwidth Memory holds your model's giant tensors. It is spacious, but walking back and forth to it is slow.
2. **The Prep Counter (`VMEM`):** On-chip Vector Memory (fast SRAM scratchpad) sits right next to the compute units.
3. **The Wok (`VREG`):** `8 × 128` (sublane × lane) Vector Registers where the TPU's TensorCores actually crunch numbers.

XLA:TPU lowers a program through three layers: **HLO** (High-Level Optimizer, the whole-model math graph) → **LLO** (Low-Level Optimizer, managing tile loops, DMA transfers, and compute units) → **VLIW bundles** (the final hardware instructions). Its signature speed trick is **tiled operator fusion**: instead of running one math step and shipping the answer back to `HBM`, XLA merges long chains of operations into a single fused kernel, slices tensors into `VMEM`-sized windows, streams them through `VREG`s, and writes to `HBM` only once.

<figure class="mfig-frame">
<img src="/images/xla-tpu-correctness/fig02-compiler-kitchen.svg" width="960" height="440" alt="Analogy diagram comparing loud compile-time or runtime crashes with silent numerical miscompilations inside fused TPU kernels" loading="lazy" />
<figcaption>FIG 02 // Loud crashes vs. silent corruption: compile-time assertions and runtime device hangs fail loudly like a smoke alarm, whereas a tiny index or register error inside a fused kernel silently corrupts tensor math without raising any error signal.</figcaption>
</figure>

When a compiler has a bug, it can fail in three ways:
- **Compile-time crashes:** The compiler aborts with a clear stack trace before producing a binary. Disruptive, but easy to diagnose.
- **Runtime crashes or hangs:** The binary violates hardware invariants (like an out-of-bounds DMA address) and triggers an unmistakable device exception or TensorCore timeout.
- **Silent numerical miscompilations:** The program compiles cleanly and finishes without a single warning—yet the numbers inside the tensors are subtly wrong. An off-by-one loop boundary, an overwritten register, or a skipped rounding step can silently derail a multi-million-dollar training run weeks later or inject subtle hallucinations into live inference.

You might wonder why standard automated testing doesn't catch these. XLA already has an enormous continuous integration (CI) suite: **over 40,000 static unit test definitions** that expand into **nearly 200,000 parameterized test cases**—amounting to **well over a million test executions** per full pass across CPUs, simulators, and TPU generations. Yet silent bugs still slip through for two reasons: the **combinatorial explosion** of tensor shapes, tile sizes, buffering levels, and compiler flags, and the **prohibitive cost** of running multi-week training jobs in CI. In a sample of **~200,000 production graphs**, **more than 40% exceed 10,000 nodes** even when each fused kernel is counted as a single collapsed node—and inside those nodes, `matmul` fusions reach **~700 instructions** (`p75 = 25`) while `element-wise` fusions reach **5,900 instructions**.

<figure class="mfig-frame">
<img src="/images/xla-tpu-correctness/fig01-methodology-official.avif" width="1200" height="477" alt="Official XLA from the Trenches methodology overview diagram showing proactive hybrid fuzzing and reactive hierarchical isolation" loading="lazy" />
<figcaption>FIG 01 // Methodology overview (from Cano et al., arXiv:2611.00624): Google pairs proactive hybrid compiler fuzzing (synthetic programs, fleet autotuning sweeps, and autonomous AI agent swarms) with reactive hierarchical isolation (macro-graph bisection down to micro-fusion inspection).</figcaption>
</figure>

## Three Bug Hunters: How Google Finds Bugs Before Users Do

Rather than waiting for a customer model to go off the rails, Cano et al. built a **three-stage hybrid fuzzing pipeline** that attacks the compiler from complementary angles.

<figure class="mfig-frame">
<img src="/images/xla-tpu-correctness/fig03-three-bug-hunters.svg" width="960" height="460" alt="Diagram of the three hybrid bug-hunting engines: template-guided synthetic fuzzing, fleet autotuning piggyback, and autonomous AI agent swarms" loading="lazy" />
<figcaption>FIG 03 // Three complementary bug hunters: synthetic fuzzing probes new passes from scratch, production autotuning piggybacks differential checks onto real fleet graphs at near-zero extra cost, and AI agent swarms inspect compiler code to hunt and patch deep corner cases.</figcaption>
</figure>

### 1. The Grammar-Check Test Kitchen (Template-Guided Synthetic Fuzzing)
Hand-written unit tests suffer from *developer prior bias*—engineers naturally test the edge cases they already thought of. Randomly mutating existing graphs, on the other hand, mostly produces invalid gibberish. Inspired by Csmith and QuickCheck, the team built a **type-directed bottom-up generator** over typed `Jaxpr` programs. Starting from a target output shape (such as dimensions aligned to multiples of `128` for TPU lanes), it works backward through inverse type rules to assemble valid, compact test programs from scratch and compares TPU output against a reference evaluator.

### 2. Testing While Tuning the Race Car (Autotuning Piggyback on Real Graphs)
Synthetic programs rarely match the weird topologies and memory pressures of real production models. Instead of building a separate fleet-replay cluster, the authors had a clever insight: **their production performance autotuner (`CATWILD`) was already a natural fuzzer.** Every day, the autotuner tests unusual tile sizes, window shapes, and lowering flags on the highest-impact production fusions in search of faster execution. By embedding a simple tensor-output comparison against the default compiler configuration right inside those daily autotuning sweeps, Google gained continuous correctness testing on real workloads at **near-zero marginal infrastructure cost**.

Even better, fixing bugs in *non-default* tuning candidates preempts future disasters—because today's experimental tile window can become tomorrow's default. In two real cases highlighted in the paper:
- Daily fleet fuzzing flagged a state-tracking bug in fused `conv-reduce` kernels (where a tiny scalar tracker was omitted to save a few bytes of scratchpad memory) just days before a production escalation caused a customer's evaluation metrics to **drop by 100×**.
- A second fleet-fuzzer catch in windowed reductions with packed input chunks (`P > 1`, where initialization happened only at index `0` instead of every packed boundary `P, 2P, ...`) was already being fixed when a customer nearest-neighbor pipeline reported silently losing **~30%** of top-ranked results—allowing the team to restore **top-1000 recall to >99%** immediately.

### 3. Autonomous AI Agent Swarms (Detective & Surgeon Teams)
Autotuners cannot easily reach deep backend passes (like raw `LLO` or custom kernel lowering), and raw fuzzer logs still take human hours to triage and fix. To close the loop, Google deployed **autonomous AI agent swarms** orchestrated as a tree of agent sessions in isolated code checkouts:

- **Fast simulation first:** Workers run primarily on fast instruction-set simulators with hardware-accurate MXU accumulator emulation, reserving physical TPU hardware for final bug confirmation.
- **White-box hunting:** Rather than guessing blindly, agents read XLA:TPU pass implementations to synthesize targeted fuzzer plugins.
- **Separating real bugs from fuzzer mistakes:** Verification agents run a semantic litmus test against formal HLO rules (for instance, catching a `reduce` initialized with a non-neutral value) and, for LLO-level findings, must prove the bug is reachable from an end-to-end HLO program.
- **Surgical patches & adversarial review:** Patching agents minimize reproducers, compile representative production model tiers (without full training runs) to prove real-world severity, write small atomic fixes with regression tests, and pass an **independent adversarial review swarm** before a human maintainer ever sees the pull request.

Four minimal JAX reproducers from Listing 1 of the paper show how subtle these agent-discovered and agent-patched bugs can be:
1. **Complex trigonometry (`tan` / `tanh`):** `tan(45j)` overflowed `sinh(y)` to `∞` (producing `∞ × 0 = NaN`), while `tanh(44+0j)` underflowed TPU's `f32` reciprocal to `0+0j` instead of `1+0j`.
2. **Singleton-scatter (`int8` wrap-around):** Writing to index `5` of a `300`-element array with an `int8` index wrapped `iota` modulo `256`, silently overwriting both `x[5]` and `x[261]`.
3. **Small-batch Top-K:** Folding axis `0` across `128` TPU lanes mixed up the lane-offset formula (`idx + l·M` instead of `idx·128 + l`), corrupting returned indices.
4. **Cum-sum constant folding:** Folding `cumsum` over a broadcasted `1.75` cast to `int32` then back to `float32` skipped the intermediate `int32` truncation, returning `[1.75, 3.5, ...]` instead of `[1., 2., ...]`.

## The Two-Stage Microscope: Defeating Compiler "Heisenbugs"

Finding out that a 10,000-node model produced slightly wrong numbers is only half the battle. How do you find the single faulty instruction—especially when it lives inside a fused kernel whose intermediate values never leave the chip's `VREG` registers?

<figure class="mfig-frame">
<img src="/images/xla-tpu-correctness/fig04-hierarchical-bisection.svg" width="960" height="480" alt="Two-stage hierarchical isolation diagram: Stage 1 macro-graph bisection with reverse constraint propagation, and Stage 2 micro-fusion in-place VREG stepping without barriers" loading="lazy" />
<figcaption>FIG 04 // Two-stage hierarchical isolation: Stage 1 (upstreamed to OpenXLA) bisects 10k+ node graphs down to one failing fusion using safe constraint-propagated inputs; Stage 2 halts the TensorCore and steps through the intact kernel in-place to read VREGs without triggering a Heisenbug.</figcaption>
</figure>

### Stage 1: Macro-Graph Bisection (Finding the Guilty Fusion)
Google's macro-graph isolator (upstreamed to OpenXLA as `hlo_isolation.md`) breaks a giant HLO graph into standalone subgraphs, sharding them across parallel workers. Each worker cascades from a fast unfused TPU check to a CPU reference evaluator, short-circuiting as soon as a check passes.

A crucial lesson here is fighting **false-positive fatigue**. If you feed naive random numbers into an isolated subgraph, you immediately hit `sqrt` of negative numbers or division by zero, flooding the output with `NaN` (which falsely mismatches because `NaN ≠ NaN`) or `Inf` (which masks real bugs because `Inf == Inf`). Even a **5% false-positive rate** causes engineers to ignore alerts. So instead of heavy SMT solvers, the isolator runs a **linear-time backward interval-arithmetic pass** (reverse constraint propagation) to synthesize safe inputs, and equips the reference evaluator to emulate TPU-specific transcendental approximations (Extended Unary Pipeline) and subnormal flushing to zero.

### Stage 2: Micro-Fusion Inspection (Peeking Inside Without Turning Off the Stove)
Once Stage 1 points to a single fused kernel, standard debugging hits a wall: if you insert a barrier instruction to dump intermediate tensors to `HBM`, you split the fusion—changing `VMEM` tiling, DMA pipelining, and register allocation, which frequently makes the bug vanish (**a compiler Heisenbug**).

To defeat Heisenbugs, Stage 2 **never splits the fusion**. Instead, it halts the TensorCore at fusion entry, steps through the *intact* kernel instruction by instruction, and reads `VREG` register slices directly from hardware. To avoid drowning host I/O in full tensor dumps, it computes compact **16-byte on-device statistical summaries** (`min`, `max`, `mean`, `std`) per tensor and only reconstructs full tensors where divergence first appears.

In a vivid Quantization-Aware Training (QAT) case study from the paper, user code computed the rounding residual `r = x - f32(f16(x))`. The high-level HLO preserved both casts, but the lowered kernel kept values in 32-bit `VREG`s and silently skipped the `f16` round-trip—evaluating `x - x = 0.0` across all **131,072 elements** (`0.0%` nonzero on TPU vs. `93.7–100%` on reference). Splitting the fusion spilled to `16-bit HBM` and hid the bug; in-place `VREG` stepping caught it immediately and enabled a surgical per-fusion fix (`0.00%` error) without slowing down `32-bit` math elsewhere.

## Scorecard & Lessons from the Trenches

Across Google's production XLA:TPU fleet, this framework has already driven the resolution of **142+ compiler bugs** (with **103 additional fixes under review**). Where did those bugs hide?

<figure class="mfig-frame">
<img src="/images/xla-tpu-correctness/fig05-impact-scorecard.svg" width="960" height="420" alt="Scorecard chart of the 142+ resolved XLA:TPU bugs by compiler subsystem and key engineering lessons" loading="lazy" />
<figcaption>FIG 05 // Production scorecard (Table 1 of Cano et al.): nearly half of all resolved defects (43%) lived in the lowest-level TensorCore LLO & Emitters layer, followed by HLO Simplifiers & Rewrites (25%) and Precision & Emulation Rewriters (14%).</figcaption>
</figure>

The subsystem breakdown from Table 1 shows that bugs cluster where hardware complexity is highest:
- **TensorCore LLO & Emitters (43%):** Sublane store masks, unsigned comparison mismatches, multi-tile loop revisits, and chunk-packing bugs.
- **HLO Simplifiers & Rewrites (25%):** Nested dynamic-slice index overflows, degenerate scatter indexing, and invalid loop/pad folding.
- **Precision & Emulation Rewriters (14%):** Emulated 64-bit integer divide-by-zero, IEEE-754 bitcast omissions, and complex trig overflow/underflow.
- **SparseCore Lowering (10%)** and **Custom Kernel Lowering (8%)**.

Beyond the numbers, the authors share four pragmatic lessons for anyone building compiler verification or AI coding agents:
1. **Steer AI agents away from loud crashes:** Left alone, agents naturally chase easy compile-time assertions. Steering them toward silent numerical corruption delivers far higher value per reviewer hour.
2. **Keep AI patches small and atomic:** Reviewer cognitive burden scales non-linearly with patch size. A tiny, surgical fix paired with a minimal failing unit test lets a human maintainer verify the bug in seconds.
3. **Never ship a fuzzer alert without a hermetic test:** Raw fuzzer logs get ignored; automatically converting failures into self-contained unit tests both earns engineer trust and gives AI patching agents an exact specification.
4. **Make implicit mental contracts explicit:** Modern AI agents rarely make basic off-by-one or type-narrowing mistakes—they fail on undocumented cross-pass assumptions that exist only in a senior engineer's head. Encoding those assumptions as explicit IR verifiers is the key to scaling AI-assisted compiler engineering.

<p class="mfig-source-note"><strong>Primary Sources &amp; Links:</strong> <a href="https://arxiv.org/abs/2611.00624" target="_blank" rel="noopener noreferrer">XLA from the Trenches: Correctness on TPU Workloads at Scale</a> (arXiv:2611.00624, Oct 31, 2026) · <a href="https://arxiv.org/html/2611.00624v1" target="_blank" rel="noopener noreferrer">arXiv HTML Version</a> · <a href="https://github.com/openxla/xla/blob/main/docs/hlo_isolation.md" target="_blank" rel="noopener noreferrer">OpenXLA Macro-Graph Isolation Docs</a></p>
