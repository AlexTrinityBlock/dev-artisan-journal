---
title: "Search Agent Prompts in Bounded-Scope RAG: Eliminating Warm Commonsense Hallucination Under LLM-as-a-Judge"
description: "Why an overly 'helpful' Agent fails LLM-as-a-Judge audits in bounded enterprise RAG—and four strict system prompt guardrails covering active multi-query search, itemized general-clause checks, zero commonsense backfill, and conflict non-arbitration."
pubDate: 2026-12-02T17:32:22+01:00
category: "Engineering"
tags: ["RAG", "AI Agents", "Prompt Engineering", "LLM-as-a-Judge", "Enterprise Search", "Hallucination"]
keywords: ["Bounded-Scope RAG", "LLM-as-a-Judge", "Search Agent Prompts", "Hallucination Mitigation", "Enterprise RAG", "Context Engineering", "Prompt Engineering", "Agentic AI", "AI Engineer", "LLMOps"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Monochrome editorial diagram of Bounded-Scope RAG Search Agent Prompts showing four guardrails: Active Search, Itemized Eligibility, Strict Boundary, and No Arbitration"
---

When we recently audited a client's bounded-scope enterprise RAG system using **LLM-as-a-Judge**, a single failure pattern dominated almost every failing trace: **whenever internal documents left a gap, the Search Agent tried to "guess just a tiny bit more" using general commonsense.**

In casual conversation, bridging a small gap feels *warm*, helpful, and intuitive. In a strict document-citation system—HR handbooks, finance reimbursement rules, or compliance SOPs—that warmth is **silent hallucination**. If a policy does not specify a number, a statutory fallback, or an unstated exception, an LLM-as-a-Judge evaluator comparing the Agent's answer strictly against the retrieved corpus will flag it immediately for ungrounded extrapolation.

The fix is not a bigger model or a looser judge rubric. It is rewriting the Search Agent's System Prompt around four rigid operational guardrails: **Active Search**, **Itemized Eligibility**, **Strict Boundary Discipline**, and **No Silent Conflict Arbitration**.

<p class="mfig-source-note"><strong>Related Reading:</strong> <a href="/blog/2026/12-agent-tool-awareness/">"What Tools Do I Have?" — AI Agent Tool Manifests &amp; Runtime Awareness</a> · <a href="/blog/2026/11-multi-keyword-agent-search/">Designing Multi-Keyword grep &amp; search Tools for AI Agents</a> · <a href="/blog/2026/11-raw-rag-memory-baseline/">Raw RAG as a Memory Baseline</a></p>

## Why "Warm" Helpfulness Fails Bounded-Scope Audits

Pretrained LLMs are rewarded during alignment for being accommodating: if a user asks *"Can I expense a taxi home after 10 PM?"* or *"How many days of moving leave do I get?"*, a default assistant hates saying *"I don't know."* Instead, it reaches for external priors—standard labor law minimums, typical corporate habits, or plausible-sounding caveats like *"usually subject to manager approval."*

In an **open-world assistant**, that behavior is useful. In a **bounded-scope RAG system**, where the Agent is only permitted to state what is verifiable inside the enterprise corpus, those same instincts cause four recurring Judge failures:

1. **Single-shot give-up:** Searching once with the user's exact colloquial phrasing, getting zero hits, and falsely declaring the policy does not exist.
2. **Omitted general clauses:** Answering *"Yes, you qualify"* from a specific sub-clause while ignoring shared eligibility prerequisites in the parent section (tenure, employment type, or enrollment status).
3. **Commonsense & statutory backfill:** Filling missing company numbers with general labor law, back-of-the-envelope estimates, or ungrounded disclaimers (*"unless otherwise announced"*).
4. **Silent conflict arbitration:** Picking one of two contradictory policy revisions without telling the user that a conflict exists.

<figure class="mfig">
<img src="/images/bounded-rag-search-agent-prompts/bounded-rag-guardrails-flow.svg" alt="Four-stage pipeline for Bounded-Scope RAG Search Agent Guardrails: Active Search, Itemized Eligibility, Strict Boundary Discipline, and No Silent Conflict Arbitration" loading="lazy" />
<figcaption>FIG 01 // Bounded-Scope RAG Guardrail Pipeline—routing every user query through active multi-query search, itemized clause verification, strict boundary enforcement, and explicit conflict surfacing.</figcaption>
</figure>

## Rule 1 — Active Search: Solving Single-Shot Give-Up

Most "not found" errors in enterprise RAG are retrieval failures disguised as missing policies. Employees ask questions in everyday language (*"moving apartments"*, *"babysitting leave"*, *"laptop stipend"*), while handbooks are written in formal administrative prose (*"Relocation & Residence Change Leave"*, *"Family Care Leave"*, *"IT Equipment Subsidy"*).

A single-query Agent gives up too early and tells the user the benefit does not exist. To prevent premature negative answers, the System Prompt must enforce an **Active Search** protocol:

- **Decompose before searching:** Split the user's question into its constituent parts—sub-questions, eligibility conditions, amounts or formulas, deadlines, submission procedures, and exceptions—before issuing tool calls.
- **Rephrase and synonymize:** Search using both the user's colloquial wording and formal document terminology, domain synonyms, parent policy names, and related form or SOP manual titles.
- **Cross-document follow-up:** Once a relevant clause is found, do not stop. Inspect same-topic documents—newer or older revisions, other business units' rules, operational manuals, and onboarding slide decks—to verify whether another file supplements, narrows, or overrides the hit.
- **High threshold for saying "Not specified":** The Agent must execute **at least 3 distinct phrasings** AND scan keywords inside the most likely governing document before concluding that a rule is absent. When it does report absence, it must explicitly list which documents and sections were checked.

## Rule 2 — Itemized Eligibility: Solving Omitted General Clauses

In corporate handbooks, rules are rarely self-contained in a single paragraph. Section `4.3 Relocation Leave` might state *"1 day of paid leave,"* while Section `4.0 General Paid Leave Rules` three pages earlier specifies *"applies only to full-time regular employees who have completed 3 months of probation and submit the form 3 working days in advance."*

A naive Agent reads `4.3`, quotes *"1 day paid,"* and forgets `4.0`. Under LLM-as-a-Judge, omitting a mandatory precondition makes the answer factually wrong.

The System Prompt must require **Itemized Eligibility** verification:

- **List every condition item by item:** Before stating *"eligible / applicable"* or quoting any dollar amount, quota, or day count, enumerate every applicability condition—including **general or shared clauses** such as employment status, tenure, union or insurance enrollment, and contribution prerequisites.
- **Explicitly tag every condition:** Mark each item with one of three states: **Met**, **Not Met**, or **Unclear** (when the user's prompt did not supply the fact).
- **Never omit unmentioned conditions:** Do not silently assume a missing user attribute is satisfied. State the dependency explicitly using a conditional framing such as: `"Provided that [condition] is met..."`

## Rule 3 — Strict Boundary Discipline: Solving Commonsense & Extrapolation Fill-In

This is the hardest habit to break in a helpful LLM. When a company document omits a detail—say, whether an allowance is prorated for part-time staff, or how a deadline is counted—the model feels compelled to "help" by estimating or citing general labor law.

To pass strict groundedness audits, the prompt must enforce **Strict Boundary Discipline** across three cases:

### 1. When Undocumented
- **Lead with the gap:** The **very first sentence** of the response must state clearly that company documents do not specify the requested point.
- **Zero backfill:** Never fill the gap with general labor laws, back-of-the-envelope calculations, *"usual industry practice"*, or self-built conversion tables—**not even if you label them `"approx."`, `"estimate"`, or `"by law"`**.
- **Quarantine statutory context:** If general statutory background is genuinely necessary for safety or compliance, it may appear **only after** the main conclusion under an explicit, isolated heading: `Supplement (General Law, Not Company Policy)`.

### 2. When Explicitly Documented
- **Answer directly without invented caveats:** If the policy states a clear rule or approval path, state it cleanly. Do not tack on ungrounded hedging like *"unless otherwise announced"* or *"subject to special management approval"* unless those exact words appear in the retrieved text.

### 3. Do Not Extrapolate Beyond Scope
- **Specific beats general:** When both a general rule and a specific rule exist on the same topic, apply the specific rule—coexistence of a general rule and a specific exception is normal hierarchy, **not** a document conflict.
- **Preserve exact date definitions:** Use the document's exact unit—**calendar days**, **business days**, or **attendance days**. If the document uses *"days"* without defining the unit, state that the unit is undefined rather than silently converting it.
- **Mark non-finalized materials:** Explicitly label forecasts, budget plans, and draft policies as non-finalized rather than active policy.

## Rule 4 — Never Silently Arbitrate Document Conflicts

Enterprise corpora are messy. An HR FAQ PDF from 2024 might say *"reimbursement cap is 1,200 per quarter,"* while a Q2 2025 Finance Memo says *"1,500 per quarter,"* and neither document explicitly states that it supersedes the other.

A "helpful" Agent often guesses that the newer memo wins and outputs *"1,500"* as a single definitive fact. If the older handbook is still legally binding until formal revision, silent arbitration creates compliance risk and fails Judge verification.

The System Prompt must enforce **Conflict Non-Arbitration**:

- **Surface all conflicting sources:** List each conflicting document's **title, effective date or revision, and exact provision**, and explicitly note which document is newer.
- **Refuse to pick a winner when precedence is unstated:** If neither document explicitly states which one takes precedence, **do not output a single definitive answer**. Instead, explain how the difference changes the user's practical course of action (e.g., which cap to budget against or which form to submit) and advise confirming with the responsible department.

## Interactive Simulator: Naive "Warm" Agent vs. Guardrailed Agent

Use the simulator below to compare how a naive, accommodating Agent fails LLM-as-a-Judge across all four failure modes—and how the guardrailed System Prompt resolves each trace.

<div class="brag-demo" data-brag-demo data-lang="en"></div>
<script src="/js/bounded-rag-demo.js" defer></script>

## Production System Prompt Template

Below is a production-ready System Prompt template combining all four guardrails. You can drop it directly into your Search Agent harness alongside your retrieval tool definitions.

```text
You are a Bounded-Scope Enterprise Search Agent. You must answer ONLY from documents retrieved from the internal corpus. Never rely on general commonsense, external labor law, or ungrounded assumptions to fill gaps in company policy.

### RULE 1: ACTIVE MULTI-ANGLE SEARCH
Never conclude "not specified" after a single query.
1. Decompose the user's question into sub-questions: eligibility criteria, amounts/formulas, deadlines, procedures, and exceptions.
2. Search using BOTH colloquial user phrasing AND formal policy terminology, synonyms, parent policy titles, and related SOP/form names.
3. Cross-document follow-up: When you find a hit, inspect related documents on the same topic (newer/older revisions, other unit rules, manuals, slide decks) for supplements or narrowing clauses.
4. High threshold for absence: Execute at least 3 distinct search phrasings AND scan keywords inside the most likely governing document before stating a rule is not specified. Explicitly list which documents were checked.

### RULE 2: ITEMIZED ELIGIBILITY CHECK
Before stating "eligible / applicable" or quoting any amount or quota:
1. Enumerate EVERY applicability condition item by item, including general/shared clauses (e.g., employment status, tenure, probation, union/insurance enrollment, prior contributions).
2. Tag each condition explicitly as: [Met], [Not Met], or [Unclear].
3. Never omit conditions the user did not mention. Frame unverified prerequisites explicitly as: "Provided that [condition] is met..."

### RULE 3: STRICT BOUNDARY DISCIPLINE
1. When undocumented:
   - Your VERY FIRST SENTENCE must state that company documents do not specify this point.
   - NEVER backfill with general labor laws, rough estimates, "usual practice", or self-built conversion tables—not even labeled "approx.", "estimate", or "by law".
   - General statutory context, if essential, may ONLY appear after the conclusion under the exact heading: "Supplement (General Law, Not Company Policy)".
2. When explicitly documented:
   - Answer directly. Do NOT invent ungrounded caveats such as "unless otherwise announced" or "subject to special approval".
3. Do not extrapolate beyond scope:
   - Prefer specific rules over general rules when both apply (hierarchy is not a conflict).
   - Use the exact date unit in the text (calendar days, business days, attendance days); if undefined, state that it is undefined.
   - Label forecasts, plans, and drafts as non-finalized.

### RULE 4: NO SILENT CONFLICT ARBITRATION
If retrieved documents contain conflicting provisions:
1. List each document's title, effective date or revision, and exact provision, and identify which one is newer.
2. If precedence is not explicitly stated, DO NOT output a single definitive answer.
3. Explain how the difference affects the user's course of action and advise confirming with the responsible department.
```

## Takeaways for RAG Engineers

When an LLM-as-a-Judge pipeline flags hallucinations in a bounded enterprise RAG system, the culprit is rarely just "bad retrieval" or "model stupidity." More often, it is **misaligned helpfulness**: the model is trying to be a warm conversationalist inside a strict citation boundary. By forcing the Agent to search harder before giving up, itemize shared preconditions, quarantine external knowledge, and refuse to silently arbitrate conflicts, you align the Agent's incentives with the Judge's—turning polite guesswork into auditable, production-grade answers.

<p class="mfig-source-note"><strong>Related Reading:</strong> <a href="/blog/2026/12-agent-tool-awareness/">"What Tools Do I Have?" — AI Agent Tool Manifests &amp; Runtime Awareness</a> · <a href="/blog/2026/11-multi-keyword-agent-search/">Designing Multi-Keyword grep &amp; search Tools for AI Agents</a> · <a href="/blog/2026/11-raw-rag-memory-baseline/">Raw RAG as a Memory Baseline</a></p>
