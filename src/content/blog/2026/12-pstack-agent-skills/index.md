---
title: "pstack: 60 Agent Skills, 22 Playbooks, and 24 Principles for Rigorous AI Engineering"
description: "A deep dive into backnotprop/pstack (Lauren Tan's cursor/plugins/pstack made harness-neutral): /poteto-mode routing, /arena cross-vendor grafting, /interrogate adversarial proof, and Codex/Antigravity/Claude Code adapters."
pubDate: 2026-12-11T12:44:00+01:00
category: "Agent Engineering"
tags: ["pstack", "agent-skills", "claude-code", "codex", "antigravity", "multi-agent"]
keywords: ["pstack Agent Skills", "backnotprop/pstack", "Agent Skills Standard", "Claude Code Plugins", "OpenAI Codex CLI", "Antigravity Subagents", "Multi-Agent Playbooks", "AI Coding Workflows", "AI Engineer", "Agentic AI"]
featured: false
author: "Alex Trinity"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover with the official pstack logo and guide artwork"
---

Most coding-agent prompts optimize for speed on a single turn: ask for a feature, accept a wall of plausible-looking code, and spend the next hour untangling subtle regressions. Lauren Tan (`@poteto`, React Core team and engineer at Cursor, previously Meta and Netflix) built **pstack** around the opposite premise: *"if you want to go fast, go deep first."* Originally published as `cursor/plugins/pstack` and maintained as a harness-neutral standalone mirror at `backnotprop/pstack` (v0.15.51, MIT license, 6,809 GitHub stars), pstack packages **60 Agent Skills**, **22 playbooks**, **24 engineering principles**, and **2 subagent definitions** into plain Markdown files that work across Cursor, Claude Code, Codex, Antigravity, OpenCode, and Pi.

<p class="mfig-source-note">Primary sources: <a href="https://github.com/backnotprop/pstack">backnotprop/pstack</a> · <a href="https://github.com/cursor/plugins/tree/main/pstack">cursor/plugins/pstack</a> · <a href="https://github.com/backnotprop/pstack/blob/main/skills/poteto-mode/SKILL.md">skills/poteto-mode/SKILL.md</a> · <a href="https://x.com/poteto/article/2094457600259842065?lang=en">See Pstack Blog (@poteto)</a></p>

<figure class="mfig-frame"><img src="/images/pstack/official-pstack-router.avif" alt="Official pstack guide illustration showing /poteto-mode routing tasks to playbooks and skills" width="1200" height="800" loading="eager" /><figcaption>FIG 01 // Official pstack guide visual: /poteto-mode acts as the central router, matching incoming tasks to one of 22 playbooks and dispatching specialized skills as steps fire.</figcaption></figure>

Rather than shipping a monolithic system prompt or a heavy runtime framework, pstack treats engineering rigor as a composable filesystem of `skills/<name>/SKILL.md` specifications. Every non-trivial task enters through `/poteto-mode`, which locks in a playbook checklist, enforces an inline index of 24 principles, and delegates execution to specialized workers without polluting the main conversation's context window.

---

## Architecture: 60 Skills, 22 Playbooks, and 24 Principles

The repository (`v0.15.51`, MIT) organizes its 60 skills into three functional layers: a primary router (`/poteto-mode`), 35 situational workflow skills (covering investigation, design, multi-agent execution, verification, and cleanup), and 24 standalone `principle-*` skills.

<figure class="mfig-frame"><img src="/images/pstack/fig01-pstack-architecture.svg" alt="Architecture diagram of pstack showing /poteto-mode routing to 22 playbooks, 36 workflow skills, 24 principles in 5 groups, 2 subagent definitions, and harness adapters" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // System architecture of backnotprop/pstack: /poteto-mode coordinates 22 playbooks, 24 principles across 5 groups, 2 subagent definitions, worker.md contracts, and multi-harness adapters.</figcaption></figure>

### How `/poteto-mode` Routes Work

When you invoke `/poteto-mode`, the agent does not improvise a plan from scratch. It performs three deterministic steps:

1. **Match a playbook:** It classifies the request against **22 playbooks** under `skills/poteto-mode/playbooks/`—spanning `investigation`, `bug-fix`, `perf-issue`, `hillclimb`, `runtime-forensics`, `trace-forensics`, `feature`, `refactoring`, `prototype`, `visual-parity`, `authoring-a-skill`, `eval`, `babysit`, `shipping`, `autonomous-run`, `autopilot-full`, `autopilot-stack`, `session-pickup`, `pause-safely`, `multi-phase-plan`, `worktree-cleanup`, and `opening-a-pr`.
2. **Copy steps verbatim into a todo list:** The playbook's steps become the session's active checklist, ensuring verification and PR-opening steps are never skipped.
3. **Fire situational skills on demand:** As steps execute, `/poteto-mode` pulls in `/how`, `/why`, `/architect`, `/arena`, `/swarm`, `/interrogate`, `/tdd`, `/no-comments`, `/unslop`, or `/technical-writing` as needed.

### The 24 Principles in 5 Groups

Instead of burying rules in a 500-line prompt that models ignore under context pressure, `poteto-mode` indexes 24 concise `principle-*` skills inline and links to each standalone `SKILL.md`:

| Group | Count | Principles |
| :--- | :---: | :--- |
| **Core** | 10 | `laziness-protocol`, `foundational-thinking`, `redesign-from-first-principles`, `attack-the-premise`, `subtract-before-you-add`, `minimize-reader-load`, `outcome-oriented-execution`, `experience-first`, `exhaust-the-design-space`, `build-the-lever` |
| **Architecture** | 6 | `model-the-domain`, `boundary-discipline`, `type-system-discipline`, `make-operations-idempotent`, `migrate-callers-then-delete-legacy-apis`, `separate-before-serializing-shared-state` |
| **Verification** | 5 | `prove-it-works`, `fix-root-causes`, `sequence-verifiable-units`, `test-behavior-not-implementation`, `explain-the-number` |
| **Delegation** | 2 | `guard-the-context-window`, `never-block-on-the-human` |
| **Meta** | 1 | `encode-lessons-in-structure` |

---

## Multi-Agent Execution: `poteto-agent`, `comment-sicko`, and `worker.md`

Parallelizing AI coding agents usually fails in one of two ways: either subagents drift from the main thread's engineering standards, or they stall waiting for human confirmation on trivial choices. pstack solves both with two custom subagent definitions (`agents/poteto-agent.md` and `agents/comment-sicko.md`) and an 11-line operator contract in `skills/poteto-mode/worker.md`.

<figure class="mfig-frame"><img src="/images/pstack/official-pstack-design.avif" alt="Official pstack guide illustration for architecture and multi-candidate design workflows" width="1200" height="800" loading="lazy" /><figcaption>FIG 03 // Official pstack guide visual for design workflows: settling boundaries with /architect, exploring parallel prototypes with /arena, and keeping delegates aligned via worker.md.</figcaption></figure>

- **`poteto-agent.md`:** The standard wrapper for implementation delegates spawned during a `/poteto-mode` run. It forces the subagent to read `poteto-mode`—including the inline principles index—in full before touching any file, preventing the drift that happens when an orchestrator falls back to a generic subagent type.
- **`comment-sicko.md`:** A read-only comment reviewer invoked by `/no-comments` to strip redundant inline commentary before code review while preserving comments that document external constraints (dependencies, protocols, or platform quirks).
- **`skills/poteto-mode/worker.md`:** Every spawned worker's kickoff starts with `Read <path>/worker.md before anything else.` The contract establishes four hard boundaries: work for the operator rather than the orchestrator, add no extra gates above the kickoff bar, never call an interactive question tool (make reversible choices and report them; stop only for deploys, deleted data, force-pushes to shared branches, or external messages), and keep PR descriptions to 40 lines at most with a fixed `##` heading order (`Why`, `What changed`, `Scope`, `Tradeoffs`, `Blast Radius`, `Verification`).

---

## `/arena`, `/interrogate`, and `/swarm`: Competing Designs and Adversarial Proof

Three standalone skills—`/arena`, `/interrogate`, and `/swarm`—turn multi-model diversity into structured engineering workflows.

<figure class="mfig-frame"><img src="/images/pstack/fig02-arena-interrogate-flow.svg" alt="Flow diagram comparing /arena six-phase cross-vendor grafting against /interrogate adversarial verification" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // Execution flow of /arena (6 phases: Frame, Fan out, Cross-judge, Pick, Graft, Verify) versus /interrogate (adversarial bug hunting where only run-proven findings survive).</figcaption></figure>

### `/arena`: Cross-Vendor Grafting Without Frankensteining

When a single attempt at a non-trivial design risks locking in the wrong abstraction, `/arena` runs six phases:

1. **Frame:** Define the target artifact, a 3–6 criterion grading rubric, and isolated output locations (git worktrees or `/tmp/arena-<slug>/candidate-<n>/`). Candidates only see the task, never the rubric.
2. **Fan out:** Spawn N parallel runners in the background—by default `claude-fable-5-2-high`, `claude-opus-5-5-high-fast`, and `gemini-4-neon-xhigh` (configurable via `/setup-pstack`).
3. **Cross-judge:** Spawn a read-only judge from a **different model vendor** than the parent session (treating Fable as Claude for vendor checks) to score each candidate by path label against the rubric.
4. **Pick a base:** Read every candidate end to end, compare scores against the cross-judge, and choose the base that is easiest to extend without breaking invariants.
5. **Graft:** Inspect losing candidates for 1–2 strong ideas worth porting, and fold them into the base by hand under one mental model—never mechanically copy-pasted.
6. **Verify:** Run real verification (`prove-it-works`) against the synthesized artifact.

### `/interrogate`: Only Run-Proven Findings Survive

Whereas `/arena` synthesizes a single artifact, `/interrogate` spawns adversaries across models to break an existing diff or design. Each adversary gets its own worktree with uncommitted changes copied in and a strict mandate: **report only findings proven by running real code** (a failing test, repro script, or command output showing the wrong behavior). Style nits and speculative risks are excluded. The parent session reruns every reported command to verify it breaks the stated intent, merges duplicate root causes, and drops anything that fails reproduction.

<figure class="mfig-frame"><img src="/images/pstack/official-pstack-verification.avif" alt="Official pstack guide illustration for verification and adversarial review" width="1200" height="800" loading="lazy" /><figcaption>FIG 05 // Official pstack guide visual for verification: adversarial proof in /interrogate, empirical benchmarking, and scripted verification skills.</figcaption></figure>

### `/swarm`: Parallel Coverage, Races, and Gauntlets

`/swarm` fans out N independent workers across partitioned slices (for example, running checks across every package in a monorepo) or identical-brief races (`first pass`, `rank all`, or `best-of` declared up front). Workers report `PASS`, `ISSUES`, or `BLOCKED` with exact commit SHAs and measurement methods; any worker that omits its required SHA or method is dropped and respawned once before recording a gap.

<figure class="mfig-frame"><img src="/images/pstack/official-pstack-overnight.avif" alt="Official pstack guide illustration for overnight autonomous runs and stacked PRs" width="1200" height="800" loading="lazy" /><figcaption>FIG 06 // Official pstack guide visual for overnight and autonomous runs: /poteto-mode paired with autonomous-run, autopilot-stack, and shipping playbooks.</figcaption></figure>

---

## Harness-Neutrality: Codex, Antigravity, and Claude Code

Upstream `cursor/plugins/pstack` was written with Cursor-native tool names, model slugs, and `.mdc` rules. The `backnotprop/pstack` mirror makes the entire stack portable across harnesses without breaking upstream syncs:

- **Codex explicit-only policy (`mirror-assets/codex-policy.py`):** Codex ignores `disable-model-invocation: true` in `SKILL.md` frontmatter and reads `agents/openai.yaml` instead. After each sync, `codex-policy.py` scans all 60 skills and generates `skills/<name>/agents/openai.yaml` (`policy: { allow_implicit_invocation: false }`) for the **59 explicit-only skills** (leaving `poteto-mode` alone). That keeps 59 situational skills out of Codex's startup prompt while still allowing `$skill` invocation.
- **Antigravity adapter (`docs/harness/antigravity.md`):** Maps Cursor's `Task`, `AskQuestion`, todolists, and `/loop` to Antigravity's `invoke_subagent`, `ask_question`, `update_steps`, and `schedule`. Because Antigravity's `invoke_subagent` accepts only four model tiers (`inherit`, `flash_lite`, `flash`, `pro`), the plugin loader skips `agents/poteto-agent.md` (which specifies a Cursor slug) and spawns `TypeName: "self"` with `worker.md` and `poteto-mode/SKILL.md` prepended. `/setup-pstack` writes role mappings to `~/.agents/pstack-models.md`.
- **Claude Code adapter (`docs/harness/claude-code.md`):** Maps `Task` to `Agent`, `readonly: true` to `subagent_type: "Explore"`, `environment: "cloud"` to `isolation: "worktree"`, and Cursor model slugs to `model` + `effort` pairs (`claude-opus-5-5-xhigh-fast` becomes `model: "opus"`, `effort: "xhigh"`). `/pstack:setup-pstack` writes `~/.claude/rules/pstack-models.md`, which Claude Code auto-loads into every session, and Cursor-only steps (such as Bugbot or Cursor Automations) are skipped with a single-line note.

---

## Installation and Setup

Choose the install command that matches your coding-agent harness:

```bash
# Universal Agent Skills CLI (Claude Code, Codex, Pi, Cursor, OpenCode, Antigravity)
npx skills add backnotprop/pstack

# Google Antigravity plugin install (prefixes skills as /pstack:<name>)
agy plugin install https://github.com/backnotprop/pstack

# Cursor native plugin install
/add-plugin pstack

# Claude Code plugin marketplace install (prefixes skills as /pstack:<name>)
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

Once installed, run `/setup-pstack` (or `/pstack:setup-pstack`) to detect your available models, choose a reasoning budget, and generate your local role-mapping file. From there, prefix any non-trivial engineering task with `/poteto-mode` and let the playbook router handle the rest.

<p class="mfig-source-note">Primary sources: <a href="https://github.com/backnotprop/pstack">backnotprop/pstack</a> · <a href="https://github.com/cursor/plugins/tree/main/pstack">cursor/plugins/pstack</a> · <a href="https://github.com/backnotprop/pstack/blob/main/skills/poteto-mode/SKILL.md">skills/poteto-mode/SKILL.md</a> · <a href="https://x.com/poteto/article/2094457600259842065?lang=en">See Pstack Blog (@poteto)</a></p>
