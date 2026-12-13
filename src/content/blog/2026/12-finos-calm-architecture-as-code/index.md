---
title: "Architecture as Code in the Agentic AI Era: Lessons from FINOS CALM"
description: "Why static architecture diagrams fail when AI coding agents ship code at machine speed, and how FINOS CALM turns JSON Schema Draft 2020-12, Spectral linting, and CI/CD gates into executable architectural guardrails."
pubDate: 2026-12-12T03:51:13+01:00
category: "Architecture"
tags: ["architecture-as-code", "finos-calm", "json-schema", "ai-agents", "governance", "ci-cd"]
keywords: ["FINOS CALM", "Architecture as Code", "Agentic AI Governance", "JSON Schema Architecture", "CALM CLI", "Platform Engineering", "DevSecOps", "Software Architecture", "CI/CD Guardrails", "AI Engineer"]
featured: false
author: "Alex Trinity"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "FINOS CALM Architecture as Code cover featuring the Common Architecture Language Model workflow and governance pipeline"
---

# Architecture as Code in the Agentic AI Era: Lessons from FINOS CALM

Software architecture has always suffered from a synchronization problem: the moment a system diagram is exported to a wiki page, slide deck, or whiteboard tool, it begins to rot. In the Agentic AI era, that slow drift becomes an acute operational risk. Autonomous coding agents can scaffold services, wire up new queues, and open pull requests in seconds—without remembering the unwritten boundary rules, encryption mandates, or compliance constraints that senior engineers carry in their heads. **FINOS CALM (Common Architecture Language Model)**, a graduated project under the Linux Foundation's Fintech Open Source Foundation, reframes architecture from static documentation into a **machine-verifiable JSON Schema contract** that lives alongside source code in Git and runs deterministically in CI/CD.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.infoq.com/articles/architecture-as-code-finos-calm/" target="_blank" rel="noopener noreferrer">Architecture as Code for the Agentic AI Era: Lessons from FINOS CALM</a> · <a href="https://github.com/finos/architecture-as-code" target="_blank" rel="noopener noreferrer">finos/architecture-as-code (GitHub)</a> · <a href="https://calm.finos.org/" target="_blank" rel="noopener noreferrer">calm.finos.org</a></p>

## Why Static Diagrams Break—and Why AI Agents Amplify Drift

Traditional architecture artifacts fail for three structural reasons:

1. **Disconnection from the repository:** Diagrams stored in external tools (Confluence, Miro, Lucidchart, Visio) have no lifecycle tie to `git commit`. When a developer adds a new database replica or switches an internal REST call to a public webhook, nothing in the pull request fails.
2. **Prose-based governance:** Security and platform standards—such as *"all payment-tier services must enforce mutual TLS and TLS 1.3"*—are usually written in human-readable policy docs. Humans skim them; review boards catch violations weeks too late.
3. **Agentic velocity without architectural memory:** AI coding assistants excel at local code generation, but they struggle with global system topology. Feeding an entire multi-repo codebase into an LLM context window is slow, expensive, and noisy. Without a compact, authoritative model of allowed nodes, edges, and controls, an agent will happily generate code that violates network segmentation or omits required audit controls.

CALM flips the workflow: instead of asking humans to audit sprawling AI-generated diffs against a wiki page, **the architecture model itself becomes a compact, deterministic guardrail** that both humans and agents read before writing code and validate before merging.

<figure class="mfig-frame">
<img src="/images/finos-calm/calm-workflow.svg" width="840" height="340" alt="End-to-end FINOS CALM workflow from governance schemas and service models to PR validation gates and generated documentation" loading="eager" />
<figcaption>Figure 1 // End-to-end FINOS CALM governance pipeline: platform teams author <code>.pattern.json</code> blueprints and <code>control-requirement.json</code> policies, service teams and AI agents update Git-colocated <code>.architecture.json</code> models, and <code>calm validate</code> enforces AJV + Spectral checks in CI/CD before generating diagrams and updating CALM Hub.</figcaption>
</figure>

## The Agentic Feedback Loop: Grounding AI Before It Writes Code

As highlighted in the InfoQ architectural analysis of FINOS CALM, the real shift in agentic development is **closing the loop between architectural intent and pull-request validation**. Rather than treating AI agents as unchecked code generators, CALM positions the architecture model as a structured contract at two points in the lifecycle:

- **Before code generation (Context Grounding):** An AI agent reads the service's `.architecture.json` and referenced `.pattern.json` to understand exact system boundaries, approved protocols, and mandatory security controls in a fraction of the tokens required to scan raw infrastructure-as-code or application source.
- **At pull-request time (Deterministic Gate):** When the agent proposes changes to both application code and `.architecture.json`, `calm validate` runs locally or in CI. If a required control is missing or a relationship violates a pattern, the CLI returns an immediate, structured error that the agent can self-correct before a human reviewer ever looks at the PR.

<figure class="mfig-frame">
<img src="/images/finos-calm/fig01-infoq-agentic-workflow.avif" width="600" height="767" alt="Four-stage diagram showing how FINOS CALM governs agentic development from pattern and controls through architecture file and AI coding agent to CI validation" loading="lazy" />
<figcaption>Figure 2 // How CALM governs agentic development (Source: InfoQ): central teams define <code>.pattern.json</code> and controls, Git-colocated <code>.architecture.json</code> grounds the AI coding agent, and <code>calm validate</code> in CI provides fast feedback so humans only audit clean, compliant diffs.</figcaption>
</figure>

## Inside FINOS CALM: JSON Schema Draft 2020-12 + Spectral

Under the hood, CALM does not invent a proprietary DSL that requires bespoke parsers. Instead, it builds on two battle-tested open standards:

- **JSON Schema Draft 2020-12 (validated via AJV):** Provides strict structural typing, `unevaluatedProperties` checks, `$ref` composition, and pattern inheritance. Any standard JSON Schema tooling—including IDE autocomplete in VS Code—works out of the box.
- **Spectral:** Provides rule-based semantic linting on top of structural validity. While JSON Schema verifies that fields have the right types and shapes, Spectral rules enforce cross-cutting organizational conventions (for example, requiring every external-facing node to declare an owner, or flagging deprecated protocols).

### The 5 Core Elements of a CALM Model

Every CALM architecture document is organized around five core building blocks:

| Element | Purpose | Concrete Examples |
| :--- | :--- | :--- |
| **`nodes`** | Discrete architectural components, actors, or infrastructure boundaries | Services, databases, message queues, web clients, Kubernetes clusters, external SaaS actors |
| **`relationships`** | Directed connections, network paths, and containment links between nodes | `connects` (with protocol/port interfaces), `interacts` (user-to-UI), `composed-of` (cluster containment) |
| **`flows`** | Ordered sequences of transitions representing end-to-end business or data journeys | Checkout authorization flow, trade settlement pipeline, async event fan-out |
| **`controls`** | Verifiable security, compliance, and operational requirements attached to nodes or edges | TLS 1.3 transport encryption, mutual-TLS authentication, PII tokenization, rate limiting |
| **`metadata` / ADRs** | Contextual annotations, ownership tags, and linked Architectural Decision Records | Cost center, service tier, links to Markdown ADRs explaining *why* a boundary exists |

<figure class="mfig-frame">
<img src="/images/finos-calm/fig02-calm-model-elements.avif" width="914" height="400" alt="VS Code CALM extension sidebar showing Architecture tree with Nodes, Relationships, and Flows" loading="lazy" />
<figcaption>Figure 3 // CALM Model Elements in the IDE (Source: FINOS CALM): the VS Code extension exposes <code>Nodes</code>, <code>Relationships</code>, and <code>Flows</code> as a navigable tree directly beside source files.</figcaption>
</figure>

## Separation of Concerns: Meta-Schema, Patterns, Architectures, and Controls

A common mistake in early Architecture-as-Code efforts is mixing *organizational policy* with *application topology* in a single monolithic file. CALM prevents this by cleanly separating four distinct layers:

1. **CALM Meta-Schema:** The upstream FINOS specification defining what valid `nodes`, `relationships`, `flows`, `controls`, and `metadata` look like.
2. **Patterns (`.pattern.json`):** Reusable architectural blueprints authored by platform or enterprise architecture teams. A pattern might specify that every "Tier-1 Payment Service" must include an API gateway node, a relational store, and specific mandatory control keys.
3. **Architectures (`.architecture.json`):** Concrete instances owned by product teams and stored in the service's Git repository. An architecture declares which pattern it conforms to (`$schema`) and fills in the real service IDs, interfaces, and control configurations.
4. **Control Requirements (`control-requirement.json`):** Standalone JSON Schemas defining the exact configuration shape required for a security or compliance control.

### Concrete Example: Enforcing TLS 1.3 + Mutual TLS on a Payment Service

Suppose your security team mandates that any payment-facing connection enforces **TLS 1.3** and **mutual TLS (mTLS)**. First, the security team publishes a `control-requirement.json` schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.org/schemas/controls/transport-security.control-requirement.json",
  "title": "Transport Security Control Requirement",
  "type": "object",
  "required": ["tls-version", "mutual-tls", "cipher-suite"],
  "properties": {
    "tls-version": {
      "type": "string",
      "const": "1.3"
    },
    "mutual-tls": {
      "type": "boolean",
      "const": true
    },
    "cipher-suite": {
      "type": "string",
      "enum": ["TLS_AES_256_GCM_SHA384", "TLS_CHACHA20_POLY1305_SHA256"]
    }
  },
  "additionalProperties": false
}
```

Next, the `payment-service.architecture.json` file in the service repository declares the `payment-gateway` and `payment-service` nodes, wires the relationship, and attaches the concrete control configuration referencing that requirement URL:

```json
{
  "$schema": "https://calm.finos.org/release/1.2/meta/calm.json",
  "unique-id": "payments-core-arch",
  "name": "Payments Core Architecture",
  "nodes": [
    {
      "unique-id": "api-gateway",
      "node-type": "network",
      "name": "Edge API Gateway",
      "description": "Public ingress terminating external client traffic",
      "interfaces": [
        { "unique-id": "gw-https", "protocol": "HTTPS", "port": 443 }
      ]
    },
    {
      "unique-id": "payment-service",
      "node-type": "service",
      "name": "Payment Authorization Service",
      "description": "Processes card and bank settlement requests",
      "interfaces": [
        { "unique-id": "pay-mtls", "protocol": "HTTPS", "port": 8443 }
      ]
    }
  ],
  "relationships": [
    {
      "unique-id": "gw-to-payment",
      "description": "Forwards authorized payment requests over mTLS",
      "relationship-type": {
        "connects": {
          "source": { "node": "api-gateway" },
          "destination": {
            "node": "payment-service",
            "interfaces": ["pay-mtls"]
          }
        }
      },
      "controls": {
        "transport-security": {
          "description": "Enforce TLS 1.3 with mutual TLS between gateway and payment service",
          "requirements": [
            {
              "requirement-url": "https://example.org/schemas/controls/transport-security.control-requirement.json",
              "config": {
                "tls-version": "1.3",
                "mutual-tls": true,
                "cipher-suite": "TLS_AES_256_GCM_SHA384"
              }
            }
          ]
        }
      }
    }
  ]
}
```

If an engineer—or an AI coding agent—changes `"mutual-tls"` to `false` or downgrades `"tls-version"` to `"1.2"`, **structural validation fails immediately** without waiting for a manual security review.

### Enforcing the Gate in GitHub Actions

Wiring CALM into CI/CD requires only a lightweight GitHub Actions workflow running `calm validate`:

```yaml
name: Validate CALM Architecture

on:
  pull_request:
    paths:
      - "architecture/**"
      - ".github/workflows/calm-validate.yml"

jobs:
  calm-validate:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Install FINOS CALM CLI
        run: npm install -g @finos/calm-cli

      - name: Validate architecture against pattern and controls
        run: |
          calm validate \
            -a architecture/payment-service.architecture.json \
            -p architecture/patterns/tier1-payment.pattern.json
```

When this job fails, the PR is blocked with exact JSON pointer diagnostics—giving both human developers and automated PR-fixing agents a crisp, actionable signal.

## Top-Down Workflows, Visualization, and AI Tooling

Validation is only half the story. To avoid making architecture feel like bureaucratic paperwork, the FINOS CALM ecosystem provides a suite of developer-facing commands and visual tools:

- **Top-down scaffolding (`calm generate`):** Given an approved `.pattern.json`, `calm generate` scaffolds a compliant `.architecture.json` skeleton so teams start from a valid baseline rather than writing boilerplate JSON by hand.
- **Templating & documentation (`calm template`, `calm docify`):** Because the model is structured JSON, diagrams and Markdown documentation become *build artifacts* rather than hand-maintained sources of truth. `calm docify` renders live architecture views and tables directly from the model.
- **Runtime & deployment guardrails (`CALMGuard`):** Bridges the gap between design-time models and runtime infrastructure by checking deployed configurations or IaC outputs against declared CALM controls.
- **Interactive visualization (CALM Visualizer & VS Code Canvas):** Teams can inspect nodes, containment boundaries (such as Kubernetes clusters), and relationship labels visually without maintaining separate diagram files.

<figure class="mfig-frame">
<img src="/images/finos-calm/fig03-calm-visualizer.avif" width="1200" height="834" alt="CALM Visualizer web interface rendering conference-signup.arch.json with nodes, Kubernetes cluster containment, and toggleable descriptions" loading="lazy" />
<figcaption>Figure 4 // CALM Visualizer (Source: FINOS CALM): interactive browser rendering of <code>conference-signup.arch.json</code>, automatically laying out web clients, Kubernetes cluster boundaries, load balancers, and backend services directly from JSON.</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/finos-calm/fig04-calm-trading-diagram.avif" width="1200" height="213" alt="Dark-themed CALM diagram showing Trading UI connected to Orders API" loading="lazy" />
<figcaption>Figure 5 // Generated node-and-edge view (Source: FINOS CALM): a clean <code>Trading UI</code> to <code>Orders API</code> relationship rendered directly from CALM metadata, keeping visual topology locked to the underlying schema.</figcaption>
</figure>

### Native AI Integration: `calm init-ai` and the CALM Hub MCP Server

Recognizing that AI coding assistants are now primary consumers of repository context, FINOS CALM ships dedicated AI-enablement primitives:

- **`calm init-ai`:** Scaffolds repository-level AI instructions and model context files so coding agents know where `.architecture.json` lives, which patterns apply, and how to run `calm validate` before finishing a task.
- **CALM Hub MCP Server:** Exposes organizational patterns, control schemas, and shared architecture catalogs over the **Model Context Protocol (MCP)**. Instead of guessing which internal message bus or auth gateway to use, an agent queries the CALM Hub MCP server for approved patterns and valid node identifiers in real time.

## Scaling Across Multi-Repo Organizations: 9 Canonical Directories & CURIE Collisions

Single-repo demos are easy; enterprise reality spans dozens or hundreds of repositories. Teams adopting CALM at scale have converged on a few critical operational lessons:

1. **Standardize on 9 canonical workspace directories:** In **CALM Hub** (including its GitHub-backed storage mode), organizing a shared architecture workspace around 9 canonical directories—separating `architectures/`, `patterns/`, `controls/`, `schemas/`, `domains/`, `flows/`, `adrs/`, `templates/`, and `views/`—prevents ad-hoc folder drift and makes automated discovery predictable.
2. **Run `calm workspace check` across boundaries:** Validating one service in isolation cannot catch broken cross-service links. `calm workspace check` resolves references across the entire multi-repo workspace so a renamed interface in an upstream service immediately flags downstream consumers.
3. **Prevent CURIE reference collisions:** When multiple teams define `unique-id` values or control keys independently, short identifiers like `order-db` or `auth-control` inevitably collide. Using **CURIEs (Compact URIs)** with strict organizational prefixes (e.g., `payments:service:ledger` or `sec:ctrl:mtls-13`) keeps cross-repo references globally unambiguous.

## How CALM Fits Alongside Structurizr/C4, ArchiMate, and Backstage

A frequent question from architecture teams is whether adopting FINOS CALM means throwing away existing modeling investments. In practice, CALM **complements** rather than replaces the major tools in the ecosystem:

- **Structurizr / C4 Model:** C4 excels at human-friendly hierarchical storytelling (Context, Container, Component, Code). CALM can generate C4-compatible views or serve as the *schema-validated backing store* that guarantees those C4 diagrams never drift from security controls.
- **ArchiMate:** Enterprise architects use ArchiMate for broad business-to-infrastructure portfolio mapping. CALM operates closer to the developer's Git workflow, translating high-level enterprise mandates into concrete JSON Schema gates that run on every PR.
- **Backstage:** Backstage provides the internal developer portal and service catalog (`catalog-info.yaml`). While Backstage tracks *who owns a service and where its docs live*, CALM models *how services connect, what data flows between them, and which security controls are enforced*—making CALM artifacts a natural enrichment source for Backstage entity pages.

## Practical Starting Checklist

If you want to pilot FINOS CALM without boiling the ocean:

1. **Pick one high-risk boundary** (such as a payment gateway or PII ingestion service) and author a minimal `.architecture.json` alongside its code.
2. **Encode one non-negotiable security rule** as a `control-requirement.json` (like TLS 1.3 + mTLS) rather than trying to model every enterprise policy on day one.
3. **Wire `calm validate` into GitHub Actions** so every PR—human or AI-authored—gets immediate pass/fail feedback.
4. **Run `calm init-ai`** so your team's coding agents treat the architecture model as a first-class constraint before writing a single line of implementation code.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://www.infoq.com/articles/architecture-as-code-finos-calm/" target="_blank" rel="noopener noreferrer">Architecture as Code for the Agentic AI Era: Lessons from FINOS CALM (InfoQ)</a> · <a href="https://github.com/finos/architecture-as-code" target="_blank" rel="noopener noreferrer">finos/architecture-as-code (GitHub)</a> · <a href="https://calm.finos.org/" target="_blank" rel="noopener noreferrer">FINOS CALM Official Documentation (calm.finos.org)</a></p>
