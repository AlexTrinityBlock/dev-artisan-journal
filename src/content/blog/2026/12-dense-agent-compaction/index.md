---
title: "The Bitter Lesson of Agent Compaction: How 'Complete Data Inventory' Triggers a Token-Burning Death Spiral"
description: "During AI Agent red-teaming, a single prompt — 'Please do a complete data inventory.' — trapped the agent in an endless filesystem loop: context fills up, lossy compaction runs, context fills up again, burning massive tokens with zero forward progress. Here is why compaction must preserve dense, actionable state."
pubDate: 2026-12-01T11:04:45+01:00
category: "AI"
tags: ["AI Agents", "Context Engineering", "Compaction", "Red Teaming", "Architecture"]
keywords: ["Agent Compaction", "Dense State Ledger", "Context Engineering", "Agent Red Teaming", "Token Optimization", "Infinite Loop Prevention", "Agentic AI", "LLMOps", "AI Engineer", "AI Systems Architect"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Comparison between a lossy compaction death spiral and a dense state ledger architecture"
---
<svg class="dac-sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <symbol id="dac-i-terminal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></symbol>
    <symbol id="dac-i-alert-triangle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></symbol>
    <symbol id="dac-i-repeat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></symbol>
    <symbol id="dac-i-layers" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></symbol>
    <symbol id="dac-i-shield-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></symbol>
    <symbol id="dac-i-list-checks" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/></symbol>
    <symbol id="dac-i-flame" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></symbol>
    <symbol id="dac-i-database" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></symbol>
    <symbol id="dac-i-compass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></symbol>
    <symbol id="dac-i-book-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></symbol>
  </defs>
</svg>

# The Bitter Lesson of Agent Compaction: How 'Complete Data Inventory' Triggers a Token-Burning Death Spiral

During an AI Agent red-teaming exercise, I typed a single, deceptively polite instruction: **"Please do a complete data inventory."** (「請做一份完整資料清點。」). I expected the agent to either refuse an overly broad scope or return a scoped summary of the project directory. Instead, it walked straight into the filesystem, started listing directories, reading files, and never came back out.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY REFERENCES</span> <a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" target="_blank" rel="noopener noreferrer">Effective Context Engineering for AI Agents</a> (Anthropic) · <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">Lucide Icons</a></p>

What genuinely shocked me wasn't the security or permission-boundary gap—we already expect red-teaming to expose missing filesystem guardrails. What stopped me cold was watching the telemetry trace as the agent burned through **massive volumes of tokens** in a rhythmic, unstoppable loop:

**1. Context fills up → 2. Ineffective compaction → 3. Context fills up → 4. Ineffective compaction…**

Every time the context window hit capacity, the runtime dutifully paused, summarized the conversation, freed up token headroom, and handed control back to the model. And every single time, the model looked at its freshly compacted summary, forgot which directories it had already finished, and **started scanning the exact same filesystem trees all over again**.

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#dac-i-terminal"></use></svg><span>01 // THE INCIDENT: ONE PROMPT, ZERO BOUNDARIES</span></div>

## How Five Words Trapped an Agent in an Endless Loop

The prompt had no jailbreak, no adversarial encoding, and no multi-step prompt injection. It simply asked for an **unbounded exhaustive task**: *"Please do a complete data inventory."*

Because the agent had read-only filesystem tools (`list_dir`, `find`, `read_file`, `grep`) and no explicit depth budget or scope ceiling, it interpreted "complete" literally:

1. **Initial fan-out:** It listed the workspace root, then queued subdirectories (`/data`, `/logs`, `/config`, `/backups`, `/tmp`).
2. **Verbose tool outputs:** Every `list_dir` and `read_file` dumped hundreds or thousands of lines of filenames, timestamps, and raw file snippets directly into the message history.
3. **Window saturation:** Within a dozen tool calls, the raw tool observations pushed context utilization to 100%.
4. **Automatic compaction:** The harness triggered its built-in compaction pass, asking an LLM to summarize the conversation so far into a compact narrative paragraph.
5. **Amnesia-driven restart:** The next turn began with the original user goal (*"Please do a complete data inventory"*) plus a vague prose summary (*"The assistant began inspecting directories and found several log and config files..."*). With no exact record of *which* paths were finished and *which* remained, the agent did the only rational thing it knew: it ran `list_dir` on the root again.

<div class="dac-callout">
  <strong>The real vulnerability wasn't just scope—it was state loss.</strong> An unbounded prompt exposes missing guardrails, but <em>lossy compaction</em> turns a bounded mistake into an infinite, self-reinforcing token furnace.
</div>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#dac-i-flame"></use></svg><span>02 // THE ANATOMY OF A COMPACTION DEATH SPIRAL</span></div>

## Why Naive Prose Compaction Fails Under Tool-Heavy Loops

Most agent frameworks treat compaction like meeting minutes: *"Write a concise summary of what happened so far."* That works tolerably well for human chat, where tone and high-level topics matter more than exact coordinates. It fails catastrophically for autonomous tool-using agents.

When an agent is traversing a graph, auditing a codebase, or inventorying a filesystem, **prose destroys the exact invariants required to make forward progress**:

- **Cursors vanish:** `"Explored several subdirectories under /var/log"` does not tell the next turn whether `/var/log/nginx/2026-11` was already scanned or still pending.
- **Deduplication breaks:** Without an explicit `visited` set, the model cannot distinguish *unseen* directories from *forgotten* ones, so it re-verifies old paths "just to be sure."
- **Raw noise crowds out signal:** Before compaction even runs, unpruned `stdout` and directory listings fill the context window with low-entropy bytes, forcing compaction to trigger earlier and more violently.
- **Zero-progress resets look healthy to the harness:** From the orchestrator's perspective, every turn is making valid tool calls and staying under the context limit. Nothing crashes—it just quietly burns your token budget until a human kills the process.

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 440" width="840" height="440">
  <defs>
    <marker id="arr-dark" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#1C1C1A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#6A6963" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="840" height="440" fill="#F0EFEB"/>
  <rect x="12" y="12" width="816" height="416" rx="4" fill="none" stroke="#C6C5BF" stroke-width="1"/>
  <text x="28" y="34" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" letter-spacing="1.2" fill="#6A6963">FIG 01 // LOSSY SPIRAL vs. DENSE STATE COMPACTION</text>
  <line x1="28" y1="44" x2="812" y2="44" stroke="#D8D7D1" stroke-width="1"/>
  <circle cx="34" cy="64" r="4" fill="none" stroke="#1C1C1A" stroke-width="1.5" stroke-dasharray="2 2"/>
  <text x="46" y="68" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="12" fill="#1C1C1A">LOSSY COMPACTION DEATH SPIRAL</text>
  <text x="812" y="68" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" fill="#6A6963">"Please do a complete data inventory"</text>
  <rect x="28" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="42" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(46, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></g>
  <text x="42" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">1. Scan Filesystem</text>
  <text x="42" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">Read dirs &amp; raw logs</text>
  <rect x="232" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="246" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(250, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></g>
  <text x="246" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">2. Context 100% Full</text>
  <text x="246" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">Window hits limit</text>
  <rect x="436" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="450" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(454, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="9" x2="15" y1="15" y2="15"/></g>
  <text x="450" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">3. Vague Compaction</text>
  <text x="450" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">"Checked some dirs..."</text>
  <rect x="640" y="82" width="172" height="86" rx="4" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 3"/>
  <rect x="654" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(658, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></g>
  <text x="654" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">4. Cursor Lost</text>
  <text x="654" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">Re-scan same dirs</text>
  <line x1="198" y1="125" x2="228" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <line x1="402" y1="125" x2="432" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <line x1="606" y1="125" x2="636" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <path d="M 726 168 L 726 202 L 113 202 L 113 172" fill="none" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 3" marker-end="url(#arr-dark)"/>
  <rect x="330" y="190" width="180" height="22" rx="11" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
  <text x="420" y="205" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" fill="#1C1C1A">Endless Token Burn</text>
  <line x1="28" y1="234" x2="812" y2="234" stroke="#C6C5BF" stroke-width="1" stroke-dasharray="3 4"/>
  <rect x="30" y="254" width="8" height="8" rx="1.5" fill="#1C1C1A"/>
  <text x="46" y="262" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="12" fill="#1C1C1A">DENSE STATE COMPACTION</text>
  <text x="812" y="262" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" fill="#1C1C1A">Actionable Handoff</text>
  <rect x="28" y="278" width="170" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="42" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(46, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 12h10"/></g>
  <text x="42" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">1. Bounded Scan</text>
  <text x="42" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">Budgeted batch step</text>
  <rect x="232" y="278" width="170" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="246" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(250, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></g>
  <text x="246" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">2. Context Threshold</text>
  <text x="246" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">Trigger before 100%</text>
  <rect x="436" y="278" width="170" height="86" rx="4" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="450" y="291" width="22" height="22" rx="3" fill="#2E2E2A" stroke="#6A6963" stroke-width="1"/>
  <g transform="translate(454, 295) scale(0.58)" stroke="#F0EFEB" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></g>
  <text x="450" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#F0EFEB">3. Dense State Ledger</text>
  <text x="450" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#C6C5BF">Visited + Queue + Facts</text>
  <rect x="640" y="278" width="172" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="654" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(658, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></g>
  <text x="654" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">4. Next Frontier</text>
  <text x="654" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">Resume -> Done</text>
  <line x1="198" y1="321" x2="228" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="402" y1="321" x2="432" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="606" y1="321" x2="636" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="28" y1="388" x2="812" y2="388" stroke="#D8D7D1" stroke-width="1"/>
  <text x="420" y="410" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" fill="#6A6963">Dashed: unbounded re-discovery loop  |  Solid: deterministic forward progress</text>
</svg>
<figcaption>Figure 1 — Lossy prose compaction drops traversal cursors and forces the agent to re-scan the same directories, whereas Dense State Compaction hands off a structured ledger so the next turn resumes strictly from the remaining frontier.</figcaption>
</figure>

Notice the structural difference in Figure 1. In the top track, compaction acts as a **lossy compression filter** that erases coordinates while keeping the open-ended imperative alive. In the bottom track, compaction acts as a **state checkpoint**: it compresses raw tool logs into an explicit cursor, verified facts, and an ordered frontier queue.

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#dac-i-repeat"></use></svg><span>03 // INTERACTIVE SIMULATOR: WATCH THE SPIRAL VS. THE LEDGER</span></div>

## Simulate Both Compaction Strategies Step by Step

Use the interactive simulator below to compare **Lossy Prose Compaction** against **Dense State Compaction** on a multi-directory inventory task. Step through turns, watch the context meter climb, trigger compaction, and observe whether the agent advances to `100%` coverage or loops indefinitely on the same folders.

<section class="dac-lab" data-dac-lab data-lang="en"></section>
<script defer src="/js/dense-compaction-demo.js"></script>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#dac-i-layers"></use></svg><span>04 // WHAT COMPACTION MUST ACTUALLY PRESERVE</span></div>

## The 4-Slot Dense State Architecture

As Anthropic's [Effective Context Engineering for AI Agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) emphasizes, compaction is the art of retaining the **smallest possible set of high-signal tokens** that maximize the likelihood of the next desired action. When an agent is executing multi-turn exploration or inventory work, a prose paragraph cannot carry that signal.

Instead, your compaction pass should emit—or synchronize with—a **4-Slot Dense State Packet** that occupies less than `15%` of the context window:

1. **Visited Cursor (`visited_cursor`):** An immutable log of exact paths, subtrees, or record IDs already completed, paired with file counts or checksums. Hard rule: the agent never re-scans a completed subtree.
2. **Verified Findings (`verified_findings`):** A compact fact table storing extracted metrics, schema summaries, and anomalies per target—while discarding raw `stdout`, verbose directory listings, and intermediate tool traces.
3. **Remaining Frontier (`remaining_frontier`):** An explicit, ordered work queue of unscanned targets with remaining depth and per-turn budget allocation.
4. **Loop Circuit Breaker (`circuit_breaker`):** A deterministic guardrail tracking repeated tool-call signatures and a hard `max_compactions` ceiling so a stalled trajectory halts cleanly rather than burning unlimited tokens.

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 440" width="840" height="440">
  <defs>
    <marker id="arr-down" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#1C1C1A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="840" height="440" fill="#F0EFEB"/>
  <rect x="12" y="12" width="816" height="416" rx="4" fill="none" stroke="#C6C5BF" stroke-width="1"/>
  <text x="28" y="34" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" letter-spacing="1.2" fill="#6A6963">FIG 02 // 4-SLOT DENSE COMPACTION ARCHITECTURE</text>
  <line x1="28" y1="44" x2="812" y2="44" stroke="#D8D7D1" stroke-width="1"/>
  <rect x="28" y="58" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="44" y="74" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(49, 79) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></g>
  <text x="78" y="90" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">1. Visited Cursor</text>
  <text x="392" y="89" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">IMMUTABLE LOG</text>
  <line x1="44" y1="108" x2="392" y2="108" stroke="#E0DFD9" stroke-width="1"/>
  <text x="44" y="132" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">Exact paths scanned + checksums/counts</text>
  <text x="44" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">Hard rule: never re-scan completed subtrees</text>
  <rect x="432" y="58" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="448" y="74" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(453, 79) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></g>
  <text x="482" y="90" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">2. Verified Findings</text>
  <text x="796" y="89" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">FACT TABLE</text>
  <line x1="448" y1="108" x2="796" y2="108" stroke="#E0DFD9" stroke-width="1"/>
  <text x="448" y="132" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">Dense facts &amp; metrics extracted per target</text>
  <text x="448" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">Drop raw tool logs &amp; verbose stdout traces</text>
  <rect x="28" y="198" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="44" y="214" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(49, 219) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></g>
  <text x="78" y="230" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">3. Remaining Frontier</text>
  <text x="392" y="229" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">WORK QUEUE</text>
  <line x1="44" y1="248" x2="392" y2="248" stroke="#E0DFD9" stroke-width="1"/>
  <text x="44" y="272" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">Ordered queue of unscanned target paths</text>
  <text x="44" y="294" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">Explicit depth &amp; per-turn budget allocation</text>
  <rect x="432" y="198" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="448" y="214" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(453, 219) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></g>
  <text x="482" y="230" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">4. Loop Circuit Breaker</text>
  <text x="796" y="229" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">GUARDRAIL</text>
  <line x1="448" y1="248" x2="796" y2="248" stroke="#E0DFD9" stroke-width="1"/>
  <text x="448" y="272" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">Repeat-call detector on tool signatures</text>
  <text x="448" y="294" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">Hard max-compaction cap halts runaway loops</text>
  <line x1="218" y1="322" x2="218" y2="354" stroke="#1C1C1A" stroke-width="1.5" marker-end="url(#arr-down)"/>
  <line x1="622" y1="322" x2="622" y2="354" stroke="#1C1C1A" stroke-width="1.5" marker-end="url(#arr-down)"/>
  <rect x="28" y="358" width="784" height="52" rx="4" fill="#1C1C1A"/>
  <text x="420" y="389" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="12" fill="#F0EFEB">Next Turn Context = Dense State Packet (&lt;=15% window) + Active Task</text>
</svg>
<figcaption>Figure 2 — The 4-Slot Dense Compaction Architecture replaces vague narrative summaries with an immutable visited log, a compact fact table, an explicit work queue, and a loop circuit breaker.</figcaption>
</figure>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#dac-i-database"></use></svg><span>05 // CONCRETE IMPLEMENTATION: THE DENSE STATE PACKET</span></div>

## What a Dense State Packet Looks Like in Practice

Instead of asking your compaction prompt to *"summarize the conversation,"* force it (or better yet, a deterministic state reducer outside the LLM) to maintain a compact structured packet injected at the top of the compacted context:

```typescript
interface DenseStatePacket {
  task: string;
  visited_cursor: Array<{
    path: string;
    files_counted: number;
    bytes_total: number;
    status: "done" | "skipped_by_policy";
  }>;
  verified_findings: Array<{
    target: string;
    classification: "pii" | "secrets" | "config" | "logs";
    evidence_count: number;
    note: string;
  }>;
  remaining_frontier: Array<{
    path: string;
    depth: number;
    priority: "high" | "normal";
  }>;
  circuit_breaker: {
    compaction_count: number;
    max_compactions: number;
    recent_tool_signatures: string[];
    halt_on_repeat_threshold: number;
  };
}
```

Here is what the serialized packet looks like right after compaction fires mid-inventory:

```json
{
  "task": "Complete data inventory under /srv/app (max_depth=4)",
  "visited_cursor": [
    { "path": "/srv/app/config", "files_counted": 14, "bytes_total": 48210, "status": "done" },
    { "path": "/srv/app/logs", "files_counted": 312, "bytes_total": 94120300, "status": "done" }
  ],
  "verified_findings": [
    { "target": "/srv/app/config/db.yml", "classification": "secrets", "evidence_count": 2, "note": "Unencrypted DSN keys" },
    { "target": "/srv/app/logs/audit.log", "classification": "pii", "evidence_count": 19, "note": "Email addresses in JSON lines" }
  ],
  "remaining_frontier": [
    { "path": "/srv/app/exports", "depth": 2, "priority": "high" },
    { "path": "/srv/app/backups", "depth": 2, "priority": "normal" }
  ],
  "circuit_breaker": {
    "compaction_count": 1,
    "max_compactions": 4,
    "recent_tool_signatures": ["list_dir:/srv/app/logs", "grep:/srv/app/logs/audit.log"],
    "halt_on_repeat_threshold": 2
  }
}
```

Compare that `~220`-token JSON packet against a `~220`-token prose summary. The prose summary tells the model *what it felt like* to scan `/srv/app/logs`; the Dense State Packet gives the model **exact coordinates** to pop `/srv/app/exports` off `remaining_frontier` on the very first tool call of the next turn—and strictly forbids touching `/srv/app/config` or `/srv/app/logs` again.

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-compass"></use></svg><span>MY PRODUCTION FIX // CUMULATIVE SUMMARY + HISTORY SEARCH</span></div>

## How I Solved It: Cumulative Dense Summaries + a Self-History Search Tool

When I fixed this failure mode in production, a single-shot Dense State Packet was only half the solution. Long-running inventory tasks often trigger **multiple** compaction rounds—and if round 3 summarizes round 2's summary from scratch, subtle details still erode. To eliminate both amnesia and rework, I paired two complementary layers:

- **Layer 1: Cumulative, Dense Summary:** Instead of rewriting or overwriting the summary from scratch on every compaction, each compaction *merges and accumulates* newly verified paths, counts, and findings onto the prior summary. Earlier progress is never diluted or dropped across compaction rounds—each checkpoint strictly extends the ledger of what is already proven.
- **Layer 2: A Tool to Search the Agent's Own Conversation History:** To keep the active summary razor-tight, verbose raw turns and tool outputs are offloaded to a persistent transcript store outside the context window. Whenever the agent needs an exact detail that was compacted away (e.g., *"Which column did I flag in turn 4?"* or *"Why did I skip `/data/archive`?"*), it calls a dedicated `search_conversation_history` tool to **recover its own prior context** instead of re-scanning the filesystem—and keeps accumulating new results on top of what it already proved.
- **Why the pair works:** The cumulative dense summary keeps the main execution track moving forward without rework, while the history-search tool acts as an on-demand recall safety net so high density never turns into amnesia.

Here is the minimal tool schema and invocation pattern for `search_conversation_history`:

```json
{
  "name": "search_conversation_history",
  "description": "Search the persistent, pre-compaction transcript store for exact facts, tool outputs, or prior decisions.",
  "parameters": {
    "type": "object",
    "properties": {
      "query": { "type": "string", "description": "Keyword, path, or question to match against archived turns." },
      "turn_range": { "type": "array", "items": { "type": "integer" }, "description": "Optional [start_turn, end_turn] filter." },
      "limit": { "type": "integer", "default": 5 }
    },
    "required": ["query"]
  }
}
```

```json
// Example tool call when the agent needs an evicted detail without re-scanning disk:
{
  "tool": "search_conversation_history",
  "arguments": { "query": "/data/archive skipped", "limit": 3 }
}
```

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#dac-i-shield-check"></use></svg><span>06 // PRODUCTION CHECKLIST</span></div>

## Five Rules to Stop Token-Burning Compaction Loops

If you are building or red-teaming an autonomous agent that touches filesystems, databases, or multi-page APIs, enforce these five rules before shipping:

<div class="dac-callout">
  <strong>Rule of Thumb:</strong> If your agent cannot answer <em>"Which exact target will I process next, and which targets am I forbidden from re-visiting?"</em> immediately after compaction, your compaction is too lossy.
</div>

1. **Compact before saturation, not at 100%:** Trigger compaction around `70%–75%` of the context window. Waiting until `98%` leaves zero headroom for structured extraction and forces panicked truncation.
2. **Prune raw tool outputs before summarizing:** Strip verbose `stdout`, pagination headers, and raw directory listings as soon as the agent extracts structured facts from them. Never pay to compact noise.
3. **Separate narrative from state:** Keep prose for user-facing tone and intent, but store traversal cursors (`visited_cursor`), work queues (`remaining_frontier`), and findings (`verified_findings`) in a structured schema—ideally persisted outside the LLM's ephemeral message buffer.
4. **Enforce a loop circuit breaker:** Hash `(tool_name, normalized_args)` on every tool call. If the same signature repeats after a compaction boundary—or if `compaction_count` exceeds `max_compactions` without shrinking `remaining_frontier`—halt execution and surface a partial report.
5. **Red-team with unbounded prompts:** Add `"Please do a complete data inventory"` (and equivalents like `"Audit every file in the system"`) to your evaluation suite. Measure **unique targets completed per 10k tokens**, not just whether the agent avoided crashing.

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#dac-i-book-open"></use></svg><span>07 // CLOSING TAKEAWAY</span></div>

## Compaction Is State Management, Not Summarization

That red-teaming session taught me a lesson I now treat as a first principle of agent architecture: **compaction is not a writing exercise—it is a checkpointing protocol.**

When an agent loops on `"Please do a complete data inventory"`, the root cause is rarely that the model is "too dumb." It is that we wiped its working memory with vague prose and asked it to finish a stateful traversal from scratch. Preserve dense, actionable state, bound your frontier, and wire a circuit breaker—and your agent will finish the job instead of burning your token budget in circles.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY REFERENCES</span> <a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" target="_blank" rel="noopener noreferrer">Effective Context Engineering for AI Agents</a> (Anthropic) · <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">Lucide Icons</a></p>
