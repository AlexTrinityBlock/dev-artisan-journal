---
title: "InfoQ Software Architecture Trends 2026: All 28 Trends Across the Chasm and Every 2025→2026 Shift"
description: "A structured engineering breakdown of all 28 trends in the InfoQ Software Architecture and Design Trends Report - 2026: the 1→4 Agentic AI split, Dapr's merge into Durable Execution, AI software factories, MCP/A2A governance, PQC threats, sovereign cloud, and the full diff against 2025."
pubDate: 2026-12-26T13:50:00+01:00
category: "Architecture"
tags: ["Software Architecture", "InfoQ Trends", "Agentic AI", "Harness Engineering", "MCP", "Spec-Driven Development", "Durable Execution", "Cloud Sovereignty", "OpenTelemetry"]
keywords: ["InfoQ Software Architecture Trends 2026", "Agentic AI architecture", "Harness Engineering", "AI Gateways", "Continuous AI Evaluation", "AI Software Factories", "FINOS CALM", "Model Context Protocol MCP", "Agent2Agent A2A", "Spec-Driven Development SDD", "Durable Execution Dapr", "Context and Knowledge Architecture", "Post-Quantum Cryptography PQC", "Sovereign Cloud strategy", "Crossing the Chasm architecture", "OpenTelemetry Late Majority", "Architecture Decision Records ADR", "RAG Early Majority"]
featured: false
author: "Alex.Hsiao"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for InfoQ Software Architecture and Design Trends Report 2026 featuring the adoption curve graphic and key structural shifts"
---

# InfoQ Software Architecture Trends 2026: All 28 Trends Across the Chasm and Every 2025→2026 Shift

On December 24, 2026, InfoQ's six-editor architecture panel—Rafał Gancarz, Thomas Betts, Leela Kumili, Daniel Bryant, Eran Stiller, and Matt Foster—published their annual snapshot of where software architecture practice is actually moving. Comparing the **2026 graph (28 trends)** against **2025 (29 trends)** reveals a sharp structural inflection: the catch-all *Agentic AI* label from 2025 has fractured into four distinct engineering disciplines, *Dapr* has been folded into *Durable Execution*, eleven older or niche entries have vanished, and foundational concerns like *OpenTelemetry*, *Architecture Decision Records*, and *Platform Architecture* have settled into the *Late Majority*. This guide walks through all 28 trends by adoption stage, defines every key term and acronym on first mention, and audits the exact year-over-year diff—including two subtle discrepancies between the 2026 prose and the 2025 graph image.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://www.infoq.com/articles/architecture-trends-2026/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2026</a> · Compared with <a href="https://www.infoq.com/articles/architecture-trends-2025/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2025</a> · Methodology: <a href="https://en.wikipedia.org/wiki/Crossing_the_Chasm" target="_blank" rel="noopener noreferrer">Crossing the Chasm</a> (Geoffrey Moore).</p>

---

## 1. How to Read the Graph: Five Key Takeaways and the Chasm

InfoQ plots trends along a technology adoption curve adapted from Geoffrey Moore's **[Crossing the Chasm](https://en.wikipedia.org/wiki/Crossing_the_Chasm)** model—a framework that separates early experimental adoption from mainstream enterprise use. From left to right, the graph spans four visible stages: **Innovators** (earliest experimentation), **Early Adopters** (visionary teams testing real production workloads), the **Chasm** (the gap where hype either matures into repeatable practice or stalls), **Early Majority** (pragmatic enterprise adoption), and **Late Majority** (settled, default industry practice). InfoQ deliberately omits the rightmost *Laggards* bucket from the diagram, treating saturated or declining technologies as exits from the graph.

<figure class="fig">
  <img src="/images/infoq-architecture-trends-2026/official-2026-trends-graph.avif" alt="Official InfoQ 2026 Software Architecture and Design Trends Graph showing 28 trends plotted across Innovators, Early Adopters, Early Majority, and Late Majority" width="1200" height="635" loading="lazy" />
  <figcaption>Figure 1 — Official 2026 Software Architecture and Design Trends Graph (28 items across four adoption stages, Laggards omitted). Source: <a href="https://www.infoq.com/articles/architecture-trends-2026/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2026</a>.</figcaption>
</figure>

Before diving into each bucket, InfoQ distills the 2026 landscape into **five overarching takeaways**:

1. **AI shapes the whole lifecycle:** AI adoption is no longer an isolated feature experiment; it now influences software delivery, architecture, and day-to-day operations.
2. **From RAG to Harness Engineering:** Agentic systems demand increasingly complex control logic around Large Language Models (**LLMs**—foundation models trained on broad text and code corpora). Simple Retrieval-Augmented Generation (**RAG**—grounding model prompts with fetched external documents) has evolved into *Context Engineering* and, more recently, *Harness Engineering*.
3. **AI software factories are coming:** Automated, repeatable agent-driven delivery pipelines promise higher agility and throughput, while forcing teams to rethink specification, review, and verification bottlenecks.
4. **New security threats from AI and quantum:** AI-accelerated vulnerability discovery and future quantum attacks on classical cryptography require organizations to harden their security posture proactively.
5. **Cloud strategy is under review:** Geopolitical tensions, privacy and compliance mandates, and the push for technical independence are driving enterprises to reassess single-hyperscaler dependency.

<figure class="fig">
  <img src="/images/infoq-architecture-trends-2026/fig01-2026-trends-by-stage.svg" alt="All 28 InfoQ 2026 software architecture trends grouped cleanly by adoption stage: Innovators (7), Early Adopters (9), Early Majority (7), and Late Majority (5)" width="600" height="1420" loading="lazy" />
  <figcaption>Figure 2 — Complete index of all 28 trends on the 2026 InfoQ graph, grouped by adoption stage and annotated with their movement relative to 2025 (new, split, merged, promoted, or retained).</figcaption>
</figure>

---

## 2. Innovators (7 Trends — Left of the Chasm, Earliest Stage)

Every single item in the 2026 *Innovators* column is **new** to this bucket. Together, they reveal where architects are actively inventing control planes, verification loops, security defenses, and governance formats.

### 2.1 AI Gateways *(New)*

An **AI Gateway** acts as an outbound proxy—essentially a "reverse API gateway" (**API**: Application Programming Interface)—that intercepts traffic initiated by AI agents calling LLMs, other agents, or third-party tools in real time. Instead of letting every service manage raw API keys and model endpoints directly, teams centralize security checks, cost attribution, load balancing, observability, and **payload-based model routing** (steering simpler prompts to cheaper or open-weight models while reserving frontier models for harder requests).

Tools such as **OpenRouter** and **LiteLLM** featured prominently at KubeCon NA and QCon SF as teams looked to curb inference spending and push back against early-2026 **"tokenmaxxing"** (unchecked, excessive token consumption driving runaway LLM bills). As InfoQ editor Daniel Bryant notes, AI gateways are effectively specialized API gateways solving routing and cost control across open-weight and frontier models. See InfoQ's deeper analysis in [The Missing Layer in AI Infrastructure: Aggregating Agentic Traffic](https://www.infoq.com/articles/ai-infrastructure-aggregating-agentic-traffic/).

### 2.2 Harness Engineering *(New — split from 2025 "Agentic AI")*

**Harness Engineering** refers to designing the durable execution environment wrapped around an LLM or agent: context assembly, agent memory, tool orchestration, verification loops, automated evaluation, cost limits, and observability. It blends distributed systems engineering, Site Reliability Engineering (SRE), and applied AI engineering.

Daniel Bryant captures the core architectural tension concisely:

> "The key challenge for architects is distinguishing between scaffolding that compensates for current model limitations and capabilities that address enduring architectural concerns, such as security, reliability, and governance. The former should be designed to be easily removed as models improve, while the latter should be treated as first-class architectural building blocks."

Explore ongoing coverage on the [InfoQ AI Harness Engineering Topic](https://www.infoq.com/ai-harness/) page.

### 2.3 Continuous AI Evaluation and Assurance *(New — split from 2025 "Agentic AI")*

With traditional software, behavior changes when application code changes. With AI systems, swapping a model version, tweaking a system prompt, updating a retrieval index, or modifying a tool schema can alter output quality without touching a single line of application code. **Continuous AI Evaluation and Assurance** integrates test suites, behavioral regression checks, and live production feedback directly into the release pipeline.

Eran Stiller points out why this discipline still sits in *Innovators*: while offline evals are becoming common, deciding which failures block releases, which require human review, and whether higher offline scores actually correlate with better production outcomes remains largely unsolved. InfoQ cites Spotify's multi-agent offline evaluation case study, [Multi-Agent Patterns from Spotify's AI-Powered Advertising Platform](https://www.infoq.com/presentations/spotify-multi-agent-ai-architecture/), as a leading real-world reference.

### 2.4 AI and Quantum Computing Security Threats *(New)*

This trend pairs two converging cryptographic and operational risks:

- **AI-accelerated attacks:** Adversaries use AI to discover vulnerabilities faster, compress disclosure-to-exploitation windows, and assist in cryptanalysis.
- **Quantum threats and PQC:** Future cryptographically relevant quantum computers threaten classical asymmetric algorithms such as **RSA** (Rivest–Shamir–Adleman) and **ECC** (Elliptic Curve Cryptography). **Post-Quantum Cryptography (PQC)** introduces quantum-resistant algorithms alongside *cryptographic agility* (the ability to swap algorithms cleanly without rewriting applications). Organizations must defend against **"harvest now, decrypt later"** attacks, where adversaries capture encrypted traffic today to decrypt it once quantum hardware matures.

Related references include [Post-Quantum Cryptography in Spring Boot: Four Patterns You Can Ship This Sprint](https://www.infoq.com/articles/pqc-in-spring-boot/) and the [InfoQ AI Security Topic](https://www.infoq.com/ai-security/).

### 2.5 AI Software Factories (Agentic Software Delivery) *(New)*

InfoQ draws a clear three-tier distinction:

- **AI-assisted development** helps a human engineer write, refactor, or explain code faster.
- **Agentic software delivery** lets an agent pick up a work item, inspect the repository, edit files, run tests, and open a pull request.
- An **AI software factory** makes that end-to-end pipeline repeatable across the **SDLC** (Software Development Life Cycle—from planning and specification through coding, testing, review, release, and operations), specifying inputs, permissions, required checks, and human handoff gates.

Faster code generation does not automatically produce faster software delivery; it often shifts bottlenecks upstream to work specification and downstream to code review and verification. InfoQ points to [AWS Strands Team's open-source Factory Agents (Rust preview)](https://www.infoq.com/news/2026/12/aws-strands-rust-preview/) as an early example. Rafał Gancarz calls AI software factories *"the key emerging trend that, in my view, will fundamentally alter the shape of the IT industry,"* reshaping socio-technical team dynamics across the entire SDLC.

### 2.6 Sovereign Cloud/Digital Strategy *(New)*

Cross-referenced with the [2026 InfoQ Cloud and DevOps Trends Report](https://www.infoq.com/articles/cloud-devops-trends-2026/), **Sovereign Cloud** (or digital sovereignty strategy) reflects growing executive concern—especially in Europe—over geopolitical uncertainty, strict regulatory regimes, and concentration risk on a handful of global cloud hyperscalers. It extends well beyond geographic data residency to include operational control, encryption key ownership, dependency risk on managed services and proprietary AI models, hybrid architectures, and selective **workload repatriation** (moving targeted workloads back from public hyperscalers to sovereign, private, or hybrid infrastructure for control, compliance, or cost). Follow ongoing developments on the [InfoQ Cloud Sovereignty Topic](https://www.infoq.com/sovereignty/).

### 2.7 CALM (Architecture as Code) *(New)*

**CALM (Common Architecture Language Model)**—hosted at [FINOS CALM](https://calm.finos.org/) (**FINOS**: Fintech Open Source Foundation)—is an open-source **Architecture-as-Code** specification that originated in financial services. Using a standardized, version-controlled, human- and machine-readable schema (paired with **CLI**—command-line interface—and **IDE**—integrated development environment—tooling), teams maintain living architecture definitions right alongside application code.

That machine-readability pays a double dividend in 2026: it streamlines compliance reviews in regulated industries, and it feeds AI coding agents accurate, structured context on system boundaries, architectural decisions, and security policies. InfoQ highlights [Architecture as Code for the Agentic AI Era: Lessons from FINOS CALM](https://www.infoq.com/articles/architecture-as-code-finos-calm/) and Morgan Stanley's QCon London talk by Jim Gough and Andreea Niculcea, [APIs for Agents: Rethinking API Programs in the MCP Era](https://www.infoq.com/presentations/mcp-calm-api-architecture/).

---

## 3. Early Adopters (9 Trends — Left of the Chasm, Pre-Mainstream)

*Early Adopters* is the largest bucket on the 2026 graph with **9 trends**: two split out of 2025's *Agentic AI*, two newly named protocol/practice areas, one reframed capability (*Durable Execution*), three promoted from *Innovators*, and one retained from 2025.

### 3.1 Context and Knowledge Architecture *(New — split from 2025 "Agentic AI")*

*(Note: the 2026 article intro prose refers to this entry as "Context and Knowledge Engineering," while the official graph prints "Context and Knowledge Architecture.")*

Larger context windows do not solve conflicting sources, stale policies, or ambiguous permissions. **Context and Knowledge Architecture** governs *what* an agent should know at each execution step and *which* sources it can trust—tracking provenance, freshness, access control, and retention across organizational documents, tool outputs, and working memory. When relationships between entities matter, structured **knowledge graphs** complement vector search.

Thomas Betts emphasizes that agents need appropriate context, reusable skills/tools, and structured knowledge graphs—and that human engineers need context engineering skills when directing AI to build software. Further reading: [Systemic Approach to Memory, Knowledge, and Context in Agentic AI Architectures](https://www.infoq.com/articles/agentic-ai-context-memory-knowledge/), [How Slack Manages Context in Long-Running Multi-Agent Systems](https://www.infoq.com/news/2026/04/slack-agent-context-management/), and the [InfoQ Context Engineering Topic](https://www.infoq.com/context-engineering/).

### 3.2 Production Agentic AI Architectures *(New — split from 2025 "Agentic AI")*

*(Intro prose shortens this to "Production Agent Architectures.")* Replacing last year's broad *Agentic AI* label, **Production Agentic AI Architectures** concentrates on **bounded workflows**: drawing explicit lines between what an autonomous agent may decide and what deterministic application code must enforce—tool permissions, human approval before irreversible external actions, and auditable stop/resume state.

Eran Stiller draws a sharp boundary against *Harness Engineering*:

> "Harness engineering is the set of capabilities that enable an agent. Production agent architecture is about where those capabilities live, what controls must be enforced outside the model, and who is ultimately responsible if something goes wrong."

For real-world enterprise scale, InfoQ cites [Uber Builds MCP Gateway to govern access to 800+ servers and 5,000+ AI agent tools](https://www.infoq.com/news/2026/11/uber-mcp-gateway-ai-agents/).

### 3.3 Agent Interoperability Protocols (MCP, A2A) *(New)*

Two open protocols anchor agent interoperability in 2026:

- **MCP (Model Context Protocol):** Standardizes **agent-to-tool** and agent-to-data integration, letting models invoke external APIs, databases, and enterprise systems through a unified interface.
- **A2A (Agent2Agent):** Standardizes **agent-to-agent** collaboration and task delegation across independently developed agents.

Now that basic connectivity works, architects are wrestling with capability discovery, identity, authorization, governance, scalability, and centralized registries/gateways. As Leela Kumili writes:

> "The real architectural challenge is no longer connecting an AI agent to a tool. It is managing how hundreds of agents and tools discover, trust, and interact with each other without creating another layer of tightly coupled integrations."

See the [InfoQ Model Context Protocol (MCP) Topic](https://www.infoq.com/model-context-protocol/) for ecosystem updates.

### 3.4 Spec-Driven Development (SDD) *(New)*

When AI coding tools can generate implementation code in seconds, the real bottleneck moves upstream to defining *what* the system should do. **Spec-Driven Development (SDD)** replaces ad-hoc *vibe coding* (prompt-and-iterate experimentation suitable for prototypes or small apps) with structured, versioned product requirements and technical specifications that constrain agents before they write code.

Leela Kumili summarizes the shift: *"When code is cheap to generate, the spec is where engineering judgment lives. Its quality, and the validation around it, can shape outcomes as much as the choice of model."* Deep-dive links: [InfoQ Spec-Driven Development Topic](https://www.infoq.com/spec-driven-development/) and [Spec Driven Development: When Architecture Becomes Executable](https://www.infoq.com/articles/spec-driven-development).

### 3.5 Durable Execution *(Reframed — absorbs 2025 "Dapr")*

**Durable Execution** is a workflow reliability pattern that persists execution state so long-running processes survive restarts, pause cleanly for external events or human approvals, and retry failed steps without restarting from scratch. Architects still remain responsible for **idempotency** (safe repeated execution), consistency, and compensating transactions for external side effects.

InfoQ merged 2025's **Dapr** (Distributed Application Runtime—an open-source portable runtime offering building blocks like state, pub/sub, and workflows) into *Durable Execution* to track the broader architectural capability across implementations rather than spotlighting a single project. Daniel Bryant expects durable execution to become a core capability inside **IDPs** (Internal Developer Platforms—self-service platforms providing standardized golden paths to product engineering teams). Related coverage: [Runtime-Agnostic AI Workflows: a Pattern for Production Durability and Fast Eval Iteration](https://www.infoq.com/articles/ai-workflow-pattern/) and the [InfoQ Durable Execution Topic](https://www.infoq.com/durable-execution/).

### 3.6 Small Language Models *(Promoted from 2025 Innovators)*

**Small Language Models (SLMs)** are compact, lower-latency, lower-cost models—often domain-tuned or open-weight—deployed alongside or routed behind AI gateways as practical alternatives to large frontier LLMs when full general-purpose reasoning is unnecessary.

### 3.7 Green Software *(Promoted from 2025 Innovators)*

**Green Software** engineering treats energy consumption, hardware efficiency, and carbon intensity as measurable architectural quality attributes—covering compute right-sizing, carbon-aware scheduling, and mindful AI inference footprints.

### 3.8 Cell-Based Architecture *(Retained in Early Adopters)*

**Cell-Based Architecture** partitions an application and its data into isolated, self-contained "cells" to bound blast radius during outages and simplify horizontal scaling. Adoption remains slow and deliberately targeted because its operational complexity suits high-availability, large-scale systems more than typical workloads.

### 3.9 Privacy Engineering *(Promoted from 2025 Innovators)*

**Privacy Engineering** embeds data minimization, purpose limitation, consent tracking, anonymization, and regulatory compliance directly into system design and automated pipelines—gaining urgency alongside AI data governance and regional sovereignty mandates.

---

## 4. Early Majority (7 Trends — Right of the Chasm)

Crossing the chasm into *Early Majority* signals that a pattern has moved past experimental pilots into repeatable enterprise practice.

1. **Micro Frontends *(Retained)*:** An architectural style that decomposes monolithic web UIs into independently developed, tested, and deployed frontend slices owned by separate product teams—valuable for organizational scaling, though prone to bundle-size and design-system drift without clear governance.
2. **Socio-Technical Architecture *(Promoted from 2025 Early Adopters)*:** Designing software boundaries and team topologies *together* (informed by Conway's Law), recognizing that communication structures, ownership lines, and cognitive load shape system architecture as strongly as technology choices.
3. **Data-Driven Architecture *(Promoted from 2025 Early Adopters)*:** Treating analytical and operational data flows, contracts, and quality guarantees as first-class architectural citizens rather than downstream afterthoughts.
4. **Edge Computing *(Promoted from 2025 Early Adopters)*:** Pushing compute, filtering, caching, and lightweight inference closer to users or physical devices to cut latency, reduce backhaul bandwidth, and maintain resilience during intermittent connectivity.
5. **Retrieval-Augmented Generation (RAG) *(Promoted from 2025 Early Adopters)*:** Grounding LLM responses with dynamically retrieved external documents and enterprise knowledge chunks to reduce hallucination and incorporate up-to-date facts without retraining base weights.
6. **AI-Assisted Development *(Retained on graph — see fidelity note below)*:** Integrating AI coding assistants into IDEs and review workflows to speed up drafting, refactoring, test generation, and codebase comprehension.
7. **Modular Monolith *(Retained)*:** Structuring a single deployable unit into strictly bounded internal modules with enforced interfaces—delivering clear domain separation without paying the distributed-systems tax of premature microservices.

---

## 5. Late Majority (5 Trends — Mature Mainstream)

Items in the *Late Majority* represent widely understood, broadly adopted industry defaults.

1. **Architecture Decision Records *(Promoted from 2025 Early Majority)*:** **ADRs** are concise, version-controlled documents that capture significant architectural choices alongside their context, alternatives considered, and trade-offs—now even more valuable as durable context for both human teams and AI agents.
2. **GraphQL *(Retained)*:** A strongly typed API query language and runtime enabling clients to request precisely the nested data they need in a single round trip, widely settled for aggregation and client-facing API layers.
3. **Large Language Models *(Retained on graph — see fidelity note below)*:** **LLMs**—general-purpose foundation models capable of reasoning, synthesis, and code generation—have transitioned from frontier research to standard infrastructure components across software products.
4. **OpenTelemetry *(Promoted from 2025 Early Majority)*:** Often abbreviated **OTel**, OpenTelemetry is the **CNCF** (Cloud Native Computing Foundation) vendor-neutral open standard for instrumenting, generating, collecting, and exporting distributed traces, metrics, and logs—now the default observability foundation across cloud-native and AI stacks.
5. **Platform Architecture *(Promoted from 2025 Early Majority)*:** Designing reusable internal platform layers (and self-service golden paths) that reduce cognitive load for stream-aligned product teams while standardizing security, reliability, and deployment mechanics.

---

## 6. Year-over-Year Comparison: 2025 (29 Trends) vs. 2026 (28 Trends)

Comparing the official 2025 and 2026 graphs side by side exposes how fast the architecture vocabulary is maturing: broad hype terms splinter into operational sub-disciplines, single-project labels generalize into patterns, and mature or low-momentum entries clear off the board.

<figure class="fig">
  <img src="/images/infoq-architecture-trends-2026/official-2025-trends-graph.avif" alt="Official InfoQ 2025 Software Architecture and Design Trends Graph showing 29 trends across four adoption stages for year-over-year comparison" width="1280" height="678" loading="lazy" />
  <figcaption>Figure 3 — Official 2025 Software Architecture and Design Trends Graph (29 items), included for direct visual verification against the 2026 graph. Source: <a href="https://www.infoq.com/articles/architecture-trends-2026/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2026</a>.</figcaption>
</figure>

<figure class="fig">
  <img src="/images/infoq-architecture-trends-2026/fig02-2025-vs-2026-shifts.svg" alt="Structural diff diagram mapping 2025 to 2026 InfoQ architecture trend shifts: 1-to-4 Agentic AI split, Dapr merge into Durable Execution, 10 promotions, and 11 removed or absent items" width="600" height="1090" loading="lazy" />
  <figcaption>Figure 4 — Visual diff of every structural transition between the 2025 (29 items) and 2026 (28 items) InfoQ graphs: splits, merges, promotions, removals, and unmentioned disappearances.</figcaption>
</figure>

### Complete 2025 → 2026 Transition Ledger

| Change Type | Count | Items |
| :--- | :---: | :--- |
| **Agentic AI 1→4 Split** | 1 → 4 | *Agentic AI* (2025 Innovators) split into **Harness Engineering** (Innovators), **Continuous AI Evaluation and Assurance** (Innovators), **Context and Knowledge Architecture** (Early Adopters), and **Production Agentic AI Architectures** (Early Adopters) |
| **Merge / Reframe** | 1 → 1 | **Dapr** (2025 Early Adopters) merged into **Durable Execution** (2026 Early Adopters) |
| **New Standalone (Innovators)** | 5 | AI Gateways; AI and Quantum Computing Security Threats; AI Software Factories (Agentic Software Delivery); Sovereign Cloud/Digital Strategy; CALM (Architecture as Code) |
| **New Standalone (Early Adopters)** | 2 | Agent Interoperability Protocols (MCP, A2A); Spec-Driven Development (SDD) |
| **Promoted: Innovators → Early Adopters** | 3 | Small Language Models; Green Software; Privacy Engineering |
| **Promoted: Early Adopters → Early Majority** | 4 | Socio-Technical Architecture; Data-Driven Architecture; Edge Computing; Retrieval-Augmented Generation (RAG) |
| **Promoted: Early Majority → Late Majority** | 3 | Architecture Decision Records; OpenTelemetry; Platform Architecture |
| **Removed (Saturated / moved to Laggards)** | 5 | Functional programming; Serverless; Reactive programming; HTTP/2 and gRPC; Event sourcing |
| **Dropped (Lack of significant interest)** | 3 | dApps *(was Innovators)*; WebAssembly *(was Early Adopters)*; AsyncAPI — spelled *"AsynchAPI"* in 2026 InfoQ prose *(was Early Adopters)* |
| **Absent in 2026 (Unmentioned in prose)** | 3 | **HTTP/3** *(2025 Innovators)*; **Actor model** *(2025 Late Majority)*; **Service mesh** *(2025 Late Majority)* |
| **Retained in same bucket** | 6 | Cell-Based Architecture (EA); Micro Frontends (EM); Modular Monolith (EM); AI-Assisted Development (EM\*); GraphQL (LM); Large Language Models (LM\*) |

*Stage and protocol shorthand: **EA** = Early Adopters, **EM** = Early Majority, **LM** = Late Majority; **gRPC** = Google Remote Procedure Call framework (commonly paired with **HTTP/2**); **HTTP/3** = QUIC-based third major HTTP version; **dApps** = decentralized applications.*

### Graph-vs-Prose Fidelity Note

Auditing the 2026 article prose directly against the official 2025 graph image highlights **two minor self-inconsistencies** in InfoQ's published text:

1. **`AI-Assisted Development`** already sat in *Early Majority* on the 2025 graph, even though the 2026 prose lists it among topics "moving… to the Early Majority."
2. **`Large Language Models`** already sat in *Late Majority* on the 2025 graph; the 2026 prose mentions it both as retained and in the "moved" bullet list.
3. Additionally, **three 2025 graph items**—*HTTP/3* (Innovators), *Actor model* (Late Majority), and *Service mesh* (Late Majority)—disappear from the 2026 graph without being explicitly listed in the removals text, bringing total departures from 2025 to **11 items** (5 saturated + 3 dropped + 3 unmentioned).

---

## 7. Practical Takeaways for Architects and Engineering Teams

If you are planning 2027 architecture roadmaps around this report, three pragmatic moves stand out:

- **Standardize the boring control plane before scaling agents:** Put AI gateways, OpenTelemetry instrumentation, ADRs, and explicit MCP/A2A permission boundaries in place early. These endure even as underlying models rotate every quarter.
- **Separate temporary scaffolding from permanent architecture:** Follow Daniel Bryant's heuristic for Harness Engineering—isolate prompt workarounds and brittle model glue behind clean seams so they can be deleted when frontier or open-weight models improve, while investing deeply in durable execution, provenance, security, and evaluation loops.
- **Shift rigor upstream into specs and living architecture:** Whether you adopt lightweight SDD checklists or formal FINOS CALM schemas, clear specifications and machine-readable boundaries give both human reviewers and coding agents the context needed to turn faster code generation into safer, shipped software.

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED PRIMARY SOURCES</span> <a href="https://www.infoq.com/articles/architecture-trends-2026/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2026</a> · <a href="https://www.infoq.com/articles/architecture-trends-2025/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2025</a> · <a href="https://www.infoq.com/articles/ai-infrastructure-aggregating-agentic-traffic/" target="_blank" rel="noopener noreferrer">The Missing Layer in AI Infrastructure: Aggregating Agentic Traffic</a> · <a href="https://www.infoq.com/ai-harness/" target="_blank" rel="noopener noreferrer">InfoQ AI Harness Engineering Topic</a> · <a href="https://www.infoq.com/presentations/spotify-multi-agent-ai-architecture/" target="_blank" rel="noopener noreferrer">Multi-Agent Patterns from Spotify's AI-Powered Advertising Platform</a> · <a href="https://www.infoq.com/articles/pqc-in-spring-boot/" target="_blank" rel="noopener noreferrer">Post-Quantum Cryptography in Spring Boot: Four Patterns You Can Ship This Sprint</a> · <a href="https://www.infoq.com/ai-security/" target="_blank" rel="noopener noreferrer">InfoQ AI Security Topic</a> · <a href="https://www.infoq.com/news/2026/12/aws-strands-rust-preview/" target="_blank" rel="noopener noreferrer">AWS Strands Team's open-source Factory Agents (Rust preview)</a> · <a href="https://www.infoq.com/articles/cloud-devops-trends-2026/" target="_blank" rel="noopener noreferrer">2026 InfoQ Cloud and DevOps Trends Report</a> · <a href="https://www.infoq.com/sovereignty/" target="_blank" rel="noopener noreferrer">InfoQ Cloud Sovereignty Topic</a> · <a href="https://calm.finos.org/" target="_blank" rel="noopener noreferrer">FINOS CALM Official Site</a> · <a href="https://www.infoq.com/articles/architecture-as-code-finos-calm/" target="_blank" rel="noopener noreferrer">Architecture as Code for the Agentic AI Era: Lessons from FINOS CALM</a> · <a href="https://www.infoq.com/presentations/mcp-calm-api-architecture/" target="_blank" rel="noopener noreferrer">APIs for Agents: Rethinking API Programs in the MCP Era (Morgan Stanley)</a> · <a href="https://www.infoq.com/articles/agentic-ai-context-memory-knowledge/" target="_blank" rel="noopener noreferrer">Systemic Approach to Memory, Knowledge, and Context in Agentic AI Architectures</a> · <a href="https://www.infoq.com/news/2026/04/slack-agent-context-management/" target="_blank" rel="noopener noreferrer">How Slack Manages Context in Long-Running Multi-Agent Systems</a> · <a href="https://www.infoq.com/context-engineering/" target="_blank" rel="noopener noreferrer">InfoQ Context Engineering Topic</a> · <a href="https://www.infoq.com/news/2026/11/uber-mcp-gateway-ai-agents/" target="_blank" rel="noopener noreferrer">Uber Builds MCP Gateway to govern access to 800+ servers and 5,000+ AI agent tools</a> · <a href="https://www.infoq.com/model-context-protocol/" target="_blank" rel="noopener noreferrer">InfoQ Model Context Protocol (MCP) Topic</a> · <a href="https://www.infoq.com/spec-driven-development/" target="_blank" rel="noopener noreferrer">InfoQ Spec-Driven Development Topic</a> · <a href="https://www.infoq.com/articles/spec-driven-development" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a> · <a href="https://www.infoq.com/articles/ai-workflow-pattern/" target="_blank" rel="noopener noreferrer">Runtime-Agnostic AI Workflows: a Pattern for Production Durability and Fast Eval Iteration</a> · <a href="https://www.infoq.com/durable-execution/" target="_blank" rel="noopener noreferrer">InfoQ Durable Execution Topic</a> · <a href="https://en.wikipedia.org/wiki/Crossing_the_Chasm" target="_blank" rel="noopener noreferrer">Crossing the Chasm (Wikipedia)</a></p>
