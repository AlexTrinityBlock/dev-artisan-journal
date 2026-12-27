---
title: "NVlabs nanolize: A Harness That Shrinks Codebases by ~45%–59% and Turns Briefs into Films"
description: "A technical deep dive into NVlabs/nanolize (v1.2): the open-source agent harness that shrinks codebases by 45.3%–58.8% in tokens while passing 1,318/1,318 frozen checks, isolates rewrites via worktrees and bubblewrap, and extends the same discipline into Code2Video 3D film production."
pubDate: 2026-12-27T10:15:00+01:00
category: "AI Agents"
tags: ["NVIDIA", "AI Agents", "Code2Video", "Harness Engineering", "MCP", "Token Efficiency"]
keywords: ["NVlabs nanolize", "nanolize", "Nanolize Code with Agents", "arXiv 2612.10354", "AI coding harness", "Harness Engineering", "Start nano Stay nano", "Code2Video", "nano-coding", "nano-code2video", "SKILL.md", "MCP server", "Model Context Protocol", "tiktoken", "cl100k_base", "token efficiency", "detectron2 benchmark", "nerfstudio", "llama.cpp", "bubblewrap", "strace", "codegraph", "Slurm", "Blender Cycles CUDA", "FFmpeg", "shot contract", "frozen behavior checks"]
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for NVlabs nanolize showing codebase token reduction and Code2Video multi-agent film generation"
readTime: "12 min read"
featured: false
author: "Alex.Hsiao"
---

# NVlabs `nanolize`: A Harness That Shrinks Codebases by ~45%–59% and Turns Briefs into Films

Every time an AI coding agent opens a bloated repository, it is a bit like **hiring a moving truck that charges by the box** after years of unused junk piled up in the storage room: you pay just for the crew to haul and read all the clutter, and you pay again when stale wrappers, forgotten drafts, and sprawling helper files trick the model into making fragile edits. **`NVlabs/nanolize`** tackles that mess from the outside. Built around the motto *"Start nano. Stay nano."*, it is **not a new foundation model**—it is an open-source **harness** (the workflow, isolation, and inspection layer wrapped around an existing coding agent) designed to shrink real-world codebases by roughly **45%–59% in tokens** (the basic text units LLMs read, bill, and generate) without breaking behavior, and even apply the exact same tidy-blueprint discipline to turning plain-text briefs into rendered 3D films.

<p class="mfig-source-note"><strong>Primary Sources:</strong> Paper: <a href="https://arxiv.org/abs/2612.10354" target="_blank" rel="noopener noreferrer">Nanolize Code with Agents</a> · Repository: <a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a> · Project Page: <a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize</a> · Docs: <a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">Documentation</a> · Agent Skill <code>nano-coding</code>: <a href="https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-skill/SKILL.md</a> · Agent Skill <code>nano-code2video</code>: <a href="https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-code2video/skill/SKILL.md</a> · Companion Results Org: <a href="https://github.com/nanolize" target="_blank" rel="noopener noreferrer">github.com/nanolize</a> · Code2Video Comparison Page: <a href="https://nanolize.github.io/nanolize-code2video-page/" target="_blank" rel="noopener noreferrer">nanolize-code2video-page</a>.</p>

<figure class="mfig"><img src="/images/nanolize/official-banner.svg" alt="Official NVlabs nanolize banner and project identity" width="838" height="335" loading="lazy" /><figcaption><strong>NVlabs/nanolize (Apache-2.0, v1.2).</strong> An open-source harness and Agent Skill suite from NVIDIA Research focused on token-efficient, behavior-preserving codebases and procedural 3D video generation.</figcaption></figure>

> **At a Glance (`NVlabs/nanolize` snapshot):**
> - **License & Release:** Apache-2.0 (permissive open-source license) · Core **CLI** (command-line interface) `v1.2` · Code2Video harness `v0.1.0` (research preview) · **3,885 GitHub stars**
> - **Runtime Stack:** Python `>=3.11` · `mcp>=2.3,<3` (**MCP**, Model Context Protocol—a standard bridge allowing AI clients to invoke external tools) · `tiktoken==0.12.0` (OpenAI's fast tokenizer library)
> - **Reported Suite Totals:** **−45.3%** average tokens across 9 Python repos (**715/715** checks) and **−58.8%** across 14 multi-language repos (**603/603** checks) = **1,318/1,318** combined checks passed
> - **Code2Video Extension:** **−51.4%** code tokens, **−68.7%** session tokens, and **−53.2%** cost across 23 comparisons, plus 7 full showcase short films

### Plain-Language Cheat Sheet: Everyday Analogies

New to agent harnesses? Think of `nanolize` through these everyday comparisons:

| Technical Term | Everyday Analogy | Why It Matters |
| :--- | :--- | :--- |
| **Token bloat** | Paying a moving truck by the box for years of dusty storage clutter | Every extra line costs money and confuses the AI when reading or editing |
| **Harness vs. model** | A clean kitchen workflow & inspection checklist—not a smarter chef | Better rules and boundaries improve results even with the same AI |
| **Frozen baseline checks** | Locking the answer sheet before the student starts the exam | The AI cannot rewrite or soften the test just to pass |
| **`core` vs. `all` scope** | Clearing out unused spare rooms vs. reorganizing the same kitchen | Keeps clear whether features were dropped or simply written tighter |
| **Product Mode (`bwrap` sandbox + `strace` tracer)** | A locked test kitchen that logs every ingredient touched, judging the cake by look (`accept=visual`) or every grain of flour (`accept=exact`) | Protects video and 3D renders when plain text tests aren't enough |
| **`nano-code2video`** | Drafting a crisp storyboard & Blender blueprint instead of dumping props on stage | Cuts bloated 3D scene scripts so multi-agent filmmaking stays manageable |

---

## 1. What `nanolize` Actually Is: Four Components, One Philosophy

In agent engineering, a **harness** is the guardrail layer around an LLM (Large Language Model). Think of it as the **kitchen workflow and inspection checklist—not a smarter chef**: it sets up a clean prep table, measures the original dish, enforces clear station boundaries, and checks the finished plate before anything goes out the door. `nanolize` ships as **four distinct components** inside one repository, so you can adopt just the lightweight skill or run the full cluster-scale film pipeline:

| Component Path | Role in the Suite | Maturity |
| :--- | :--- | :--- |
| **`nanolize/`** | Core Python CLI and **MCP** server (`nanolize serve`) managing worktrees, capability selection, frozen checks, rewrite isolation, and verification. | Release **`v1.2`** |
| **`nano-skill/SKILL.md`** | The **`nano-coding`** Agent Skill (a **`SKILL.md`** file is a portable Markdown instruction sheet that teaches coding agents like Claude Code, Codex, or Antigravity reusable workflows). Guides agents to write minimal, direct code on new tasks. | Release **`v1.2`** |
| **`nano-code2video/skill/`** | The **`nano-code2video`** Agent Skill (`SKILL.md`), teaching agents to build compact procedural **Blender** scenes from text briefs instead of sprawling scripts. | Release **`v1.2`** |
| **`nano-code2video/harness/`** | Multi-agent production orchestrator built for **Slurm** (an **HPC**—high-performance computing—job scheduler used on **GPU**, or graphics processing unit, clusters via commands like `sbatch`/`squeue`) to coordinate parallel modeling, animation, and rendering agents for full short films. | **`v0.1.0` research preview** |

The idea connecting all four pieces is down-to-earth: **codebases stay easy for AI agents to work in only when clutter is cleared out systematically and kept out on every new feature.** Instead of repeating *"please write cleaner code"* and hoping for the best, `nanolize` turns tidying up into a repeatable, checkable pipeline.

---

## 2. Inside the 6-Step Nanolization Workflow

Rather than letting an agent renovate your living room while peeking at the grading sheet (your test suite), `nanolize` splits every rewrite into **six isolated stages**—just like keeping the **exam question writer** separate from the **test taker**:

<figure class="mfig"><img src="/images/nanolize/fig01-nanolize-workflow.svg" alt="Six-step NVlabs nanolize workflow diagram from isolated Git worktree through capability selection, frozen baseline checks, isolated rewrite context, and separate verification and repair" width="880" height="310" loading="lazy" /><figcaption><strong>The 6-step <code>nanolize</code> workflow.</strong> Evidence collection, capability scoping, baseline freezing, isolated rewriting, and separate verification prevent the rewriting agent from gaming tests or leaving unverified diffs on your main branch.</figcaption></figure>

1. **Isolated Git Worktree (`nanolize/input-<id>`):** `nanolize` opens a clean side workspace using **git worktree** (Git's multi-checkout isolation feature) on a dedicated branch (`nanolize/input-<id>`), like moving into a practice room so your main working copy and history stay untouched if you cancel or compare changes later.
2. **Static Evidence & Optional `codegraph`:** The harness checks imports, entry points, file sizes, and dependencies. Optionally, it uses **`codegraph`** (a lightweight static code-graph index)—like a quick floor plan—so agents can see how files connect without hauling every file into memory.
3. **Capability Selector (`core` vs. `all`, `required` Protected):** In `nanolize`, a **capability** is a distinct, user-facing feature extracted from the repo. An interactive planner lets you choose between **`core`** capabilities (like clearing out unused spare rooms) or **`all`** capabilities (like reorganizing the exact same kitchen without throwing away a single tool), while marking essential contracts as **`required`** so nothing vital gets tossed.
4. **Frozen Baseline Tests:** Before a single line is rewritten, `nanolize` records and locks **frozen behavior checks**—test commands and expected outputs from the original repo. That locks the answer sheet before the student starts writing, so the rewrite cannot edit or lower the grading rubric.
5. **Isolated Rewrite Context:** The rewriting agent works in a strictly stripped room: **no original test files and no Git history** are mounted, so it cannot copy old scaffolding from past commits or memorize test shortcuts. Any read-only file lending is explicitly disclosed in the run metadata. Each target also gets a **50% advisory token target** measured with **`cl100k_base`** (the standard subword tokenizer encoding inside **`tiktoken`**).
6. **Separate Verification & Repair:** A separate verifier grades the rewritten code against those frozen checks. Failures enter a bounded repair loop, and the harness outputs a clear diff alongside exact token savings.

<figure class="mfig"><img src="/images/nanolize/official-capability-planner.avif" alt="Official NVlabs nanolize capability planner UI showing core vs all capabilities and required feature locks" width="960" height="1293" loading="lazy" /><figcaption><strong>Capability Planner UI.</strong> Users choose between keeping <code>core</code> or <code>all</code> capabilities before freezing baseline checks, with <code>required</code> behaviors locked against deletion. <em>Source: <a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>.</em></figcaption></figure>

> **Why hide the original tests from the rewriter?** For the same reason teachers don't hand out the exact answer key during an exam: if an agent sees every unit-test assertion, it can memorize edge cases or skip real logic while still "passing." Keeping the *rewriter* separate from the *frozen verifier* ensures the smaller code genuinely does the job.

---

## 3. Benchmark Results: Python, Multi-Language, and `llama.cpp`

The official `NVlabs/nanolize` repository reports evaluations across **23 open-source repositories** spanning Python and seven additional ecosystems, with **1,318 out of 1,318** frozen checks passing.

### 3.1 Nine Python Repositories (−45.3% Avg Tokens, 715/715 Checks)

<figure class="mfig"><img src="/images/nanolize/fig02-python-benchmarks.svg" alt="Bar chart of token reductions across 9 Python repositories benchmarked with NVlabs nanolize averaging minus 45.3 percent with 715 of 715 checks passing" width="880" height="420" loading="lazy" /><figcaption><strong>Official Python benchmark suite (9 repositories).</strong> Token reductions measured with <code>cl100k_base</code> range from <strong>−36.0%</strong> (<code>detectron2</code>) to <strong>−59.2%</strong> (<code>more-itertools</code>), averaging <strong>−45.3%</strong> with every single frozen check passing (715/715).</figcaption></figure>

| Repository | Token Reduction | Frozen Checks | Notes |
| :--- | :--- | :--- | :--- |
| **`detectron2`** | **−36.0%** (`576,472` → `368,720`) | 222 / 222 | Largest Python codebase in the suite; computer-vision library |
| **`bidict`** | **−51.7%** | 53 / 53 | Bidirectional mapping library |
| **`click`** | **−39.1%** | 102 / 102 | Composable CLI framework |
| **`more-itertools`** | **−59.2%** | 10 / 10 | Highest Python percentage reduction |
| **`packaging`** | **−47.5%** | 123 / 123 | Core Python packaging utilities |
| **`python-dotenv`** | **−48.2%** | 10 / 10 | `.env` file parser |
| **`requests`** | **−40.1%** | 101 / 101 | HTTP client library |
| **`tomli`** | **−46.7%** | 17 / 17 | TOML parser |
| **`tqdm`** | **−39.5%** | 77 / 77 | Progress bar library |
| **9-Repo Average / Total** | **−45.3%** | **715 / 715** | 100% pass rate on frozen checks |

### 3.2 Multi-Language Suite & Downstream Agent Savings

Beyond Python, the project evaluated **14 multi-language repositories across 7 programming languages**, reporting **−58.8% average source tokens** with **603/603** frozen checks passing—bringing the combined 23-repository benchmark to **1,318/1,318**.

Even more practical than raw disk savings is what happens **after** nanolization when another AI agent tries to work in the repository. On **`detectron2`**, downstream agent token usage dropped across every phase:

| Downstream Agent Task (`detectron2`) | Token Savings |
| :--- | :--- |
| **Understand** (reading & tracing code) | **−36.5%** |
| **Modify** (planning & authoring edits) | **−24.2%** |
| **Execute** (running & checking tasks) | **−35.1%** |

### 3.3 The `ggml-org/llama.cpp` Caveat (−94.8% Scoped)

Headline numbers can mislead when a repository contains thousands of untouched files. On **`ggml-org/llama.cpp`**, the project explicitly qualifies its **−94.8%** figure (`8,820,651` → `462,473` tokens): that percentage **excludes unchanged files**. Specifically:

- **64 files** were rewritten into **63 compact files**
- **689 files** were kept unchanged
- **1,609 files** were left out of the scoped run
- Verification ran against **80 C++ test files**, passing **104/104** checks

That transparency matters: think of it as deeply tidying **one busy workbench** rather than emptying the whole warehouse. `nanolize` achieved massive compaction on the *targeted surface*, not by silently deleting 95% of all llama.cpp backends.

### 3.4 Visual Output Parity: Detectron2 & Nerfstudio

For vision and 3D pipelines, passing unit tests isn't enough—rendered pixels still need to match. Below are the official side-by-side comparisons showing instance-segmentation mask predictions in **Detectron2** and **3D Gaussian Splatting / NeRF** (Neural Radiance Fields) renders in **Nerfstudio** before and after nanolization:

<figure class="mfig"><img src="/images/nanolize/detectron2-orig-vs-nano.avif" alt="Side-by-side comparison of Detectron2 original vs nanolized instance segmentation mask output" width="1200" height="660" loading="lazy" /><figcaption><strong>Detectron2 visual parity.</strong> Original (left) vs. nanolized (right) segmentation outputs remain visually aligned after shrinking source tokens from 576,472 to 368,720 (−36.0%, 222/222 checks). <em>Source: <a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>.</em></figcaption></figure>

<figure class="mfig"><img src="/images/nanolize/nerfstudio-orig-vs-nano.avif" alt="Side-by-side comparison of Nerfstudio original vs nanolized 3D splat render output" width="1200" height="660" loading="lazy" /><figcaption><strong>Nerfstudio visual parity.</strong> Original vs. nanolized 3D scene rendering stays consistent across geometry and shading after code compaction. <em>Source: <a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>.</em></figcaption></figure>

---

## 4. Product Mode (`product=video`): Isolating Visual & Render Pipelines

Standard text tests break down when what you really care about is a finished frame or video. For those workloads, `nanolize` introduces **Product Mode (`product=video`)**—essentially moving the rewrite into a **locked test kitchen** and judging the finished cake instead of just reading the recipe:

<figure class="mfig"><img src="/images/nanolize/fig03-modes-comparison.svg" alt="Comparison diagram of Standard Nanolize Mode versus Product Mode (product=video) and Code2Video Multi-Agent Harness" width="880" height="300" loading="lazy" /><figcaption><strong>Three operating surfaces in <code>nanolize</code>.</strong> Standard code-compaction mode verifies frozen tests; Product Mode (<code>product=video</code>) adds <code>strace</code> tracing, <code>bubblewrap</code> sandboxing, and render comparison; Code2Video applies the discipline to procedural 3D filmmaking.</figcaption></figure>

- **Execution Tracing (`strace`):** **`strace`** is a Linux utility that logs system calls made by a process (files opened, subprocesses spawned, libraries loaded)—like a kitchen log tracking every ingredient and pan a video render actually touches.
- **Filesystem Isolation (`bubblewrap` / `bwrap`):** **`bubblewrap`** (`bwrap`) is a lightweight unprivileged Linux container sandbox—the locked test kitchen itself. It ensures the rewritten render script cannot peek at hidden reference frames or unapproved folders.
- **Acceptance Modes:**
  - **`accept=visual`** *(default)*: judges the finished bakery cake by how it actually looks to the eye (perceptual visual equivalence) rather than demanding identical raw bytes.
  - **`accept=exact`**: checks every single grain of flour—demanding an exact pixel-for-pixel output match.
  - **Tolerance mode**: runs **3 baseline renders** (like baking three test cakes to see normal oven drift) to measure natural GPU/floating-point jitter before deciding whether a difference matters.
- **Sizing Scope:** **`sizes=one`** validates a single target resolution for speed; **`sizes=all`** checks every declared output size.
- **Known Incompatibilities:** Product Mode (`product=video`) cannot currently be combined with **`scope=`**, **`carry=`**, **`untested=`**, **`performance=on`**, or **`pair=on`**.

---

## 5. Code2Video: Compact Code as a 3D Film Engine

One of the most eye-catching parts of `NVlabs/nanolize` is **`nano-code2video`**. Instead of asking an image/video diffusion model to hallucinate pixels directly, agents write procedural **Blender 4.5.17 LTS** (**LTS**, Long-Term Support) Python scripts, render frames with **Cycles CUDA** (Blender's physically based ray tracer accelerated by **CUDA**, NVIDIA's parallel GPU computing platform), and assemble audio/video with **FFmpeg** (the open-source media transcoding toolkit).

Why does `nanolize` help here? Without discipline, complex 3D scenes quickly turn into gigantic, unreadable script dumps—like **dumping a messy pile of props onto a stage**. With `nano-code2video`, agents instead write a **clean storyboard and Blender blueprint**: every scene follows a **shot contract** (a structured shot list defining camera framing, timing, subjects, and deliverables) and uses a **lock** (a saved checkpoint so later edits cannot accidentally knock an already-approved shot out of place).

Across **23 Code2Video comparisons** published on the companion comparison page, compact nano-style generation reduced:

| Code2Video Metric (23 Comparisons) | Reported Reduction |
| :--- | :--- |
| **Code tokens** | **−51.4%** |
| **Session tokens** | **−68.7%** |
| **Estimated total cost (USD)** | **−53.2%** *(some entries estimated)* |

### The 7 Official Showcase Films

The repository also documents seven full short films produced with the **`nano-code2video/harness/`** multi-agent preview (`v0.1.0`):

| Film Title | Duration | Agent Runs | Total Tokens | Cost (USD) | GPU Hours |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Apollo 11** | 232 s | 14,271 | 23,381M | \$14,660.39 | 500.43 |
| **Rally in the Rain** | 40 s | 515 | 6,281M | \$4,518.60 | 731.30 |
| **Space Elevator** | 28 s | 1,103 | 1,833M | \$1,211.43 | 39.44 |
| **Nano Interstellar** | 30 s | 761 | 1,039M | \$703.72 | 25.40 |
| **The Last Bowl** | 30 s | 364 | 1,088M | \$691.30 | 41.18 |
| **Relay Station** | 15 s | 172 | 598M | \$376.60 | 22.81 |
| **The Watchmaker** | 15 s | 181 | 548M | \$358.44 | 25.08 |

> **Important accounting caveat:** Per the official documentation, these figures represent **full production totals**, and **GPU hours reflect allocated cluster time including idle periods**—not pure kernel execution time. They are best read as realistic research-scale budgets rather than minimal consumer rendering costs.

---

## 6. Installation, CLI, MCP, and Agent Skill Setup

`nanolize` requires **Python `>=3.11`** and can be installed with **`uv`** (Astral's fast Rust-based Python package manager) or **`pipx`** (a tool for installing Python CLI apps in isolated virtual environments):

```bash
# Install the core CLI with uv (recommended) or pipx
uv tool install "git+https://github.com/NVlabs/nanolize.git"
# or:
pipx install "git+https://github.com/NVlabs/nanolize.git"

# Check version and inspect a target repository
nanolize --version
nanolize plan /path/to/repo

# Always preview cleanup before stopping active runs
nanolize stop --dry-run
```

> **Safety note:** Think of **`nanolize stop --dry-run`** as checking the list before hitting "off"—always preview first when managing long-running jobs so you can confirm exactly which active worktree or Slurm/render processes will be stopped.

### Connecting Coding Agents via MCP or Skills

To expose `nanolize` directly inside **Claude Code**, **Codex**, or **Antigravity** (or any MCP-compatible client), start the `stdio` (standard input/output) MCP server with:

```bash
nanolize serve
```

Example MCP configuration snippet:

```json
{
  "mcpServers": {
    "nanolize": {
      "command": "nanolize",
      "args": ["serve"]
    }
  }
}
```

If you only want the lightweight coding discipline without running the full worktree harness, copy or register the standalone **`SKILL.md`** files directly:

- **`nano-coding`:** [`nano-skill/SKILL.md`](https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md) — keeps day-to-day feature work concise and direct.
- **`nano-code2video`:** [`nano-code2video/skill/SKILL.md`](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md) — structures procedural Blender/Cycles/FFmpeg scene generation.

<figure class="mfig"><img src="/images/nanolize/official-tutorial-poster.avif" alt="Official NVlabs nanolize tutorial video poster showing quickstart workflow preview" width="1280" height="720" loading="lazy" /><figcaption><strong>Official tutorial preview.</strong> Walkthrough poster from the <code>NVlabs/nanolize</code> documentation illustrating CLI planning, capability locking, and verified compaction. <em>Source: <a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize/doc</a>.</em></figcaption></figure>

---

## 7. Honest Limitations & What to Watch Before Adopting

Credit to the authors: `LIMITATIONS.md` and the official docs are unusually candid about what `nanolize` **does not** claim:

1. **It is a harness, not a silver bullet:** Quality still depends heavily on the underlying coding agent model you plug in. Furthermore, the official 23-repository benchmark tables **do not state exact model names or wall-clock runtimes** for every run, so reproduce results on your own stack before budgeting **CI** (Continuous Integration) time.
2. **Product Mode is Linux-heavy:** `strace` tracing and `bubblewrap` (`bwrap`) isolation target Linux environments; macOS/Windows users will need a Linux container or **VM** (Virtual Machine) for `product=video`.
3. **Code2Video cluster requirements:** While the `nano-code2video` Skill itself is lightweight, the full `nano-code2video/harness/` (`v0.1.0` research preview) assumes **Slurm**, **Blender 4.5.17 LTS**, **FFmpeg**, and a minimum of **4 CUDA GPUs** (with an **80-GPU cap** shown in the production example configuration).
4. **Scoped vs. whole-repo metrics:** As the `llama.cpp` example proves, always check whether a reported token reduction measures *all* files in a repository or only the *rewritten subset*.
5. **Advisory, not guaranteed 50% target:** The 50% `cl100k_base` rewrite target guides the agent without forcing unsafe deletion—which is why `detectron2` naturally lands at −36.0% while `more-itertools` reaches −59.2%.

---

## Key Takeaway

`NVlabs/nanolize` is one of the cleanest demonstrations yet that **harness engineering beats prompt nagging**. By separating capability selection, frozen baseline verification, isolated rewriting, and visual/product acceptance, it gives teams a repeatable way to shrink real-world codebases by roughly **45%–59%** while keeping every check green—and proves the same discipline scales all the way to procedural 3D filmmaking. If you maintain an AI-assisted repository that feels heavier every month, start with `nano-skill/SKILL.md` for new work, then test `nanolize` on one isolated worktree with frozen checks.

---

<p class="mfig-source-note"><strong>Verified Primary Sources:</strong> Paper: <a href="https://arxiv.org/abs/2612.10354" target="_blank" rel="noopener noreferrer">Nanolize Code with Agents</a> · Repository: <a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a> · Project Page: <a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize</a> · Docs: <a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize/doc</a> · Agent Skill <code>nano-coding</code>: <a href="https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-skill/SKILL.md</a> · Agent Skill <code>nano-code2video</code>: <a href="https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-code2video/skill/SKILL.md</a> · Companion Results Org: <a href="https://github.com/nanolize" target="_blank" rel="noopener noreferrer">github.com/nanolize</a> · Code2Video Comparison Page: <a href="https://nanolize.github.io/nanolize-code2video-page/" target="_blank" rel="noopener noreferrer">nanolize.github.io/nanolize-code2video-page</a>.</p>
