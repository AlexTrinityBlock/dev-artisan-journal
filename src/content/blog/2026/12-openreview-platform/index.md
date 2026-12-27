---
title: "OpenReview Explained: Architecture, Review Workflows, API v2, and Ecosystem Guide"
description: "A complete technical and practical guide to OpenReview—from its 2013 UMass Amherst origins and 7 open-science pillars to 874 registered venue host groups, the 5-stage conference review workflow, the 6-object API v2 data model, all 12 official GitHub repositories, openreview-py quickstart code, and a full terminology glossary."
pubDate: 2026-12-27T07:00:00+01:00
category: "AI"
tags: ["OpenReview", "Peer Review", "Academic Publishing", "Open Science", "API"]
keywords: ["OpenReview", "openreview-py", "OpenReview API v2", "api2.openreview.net", "open peer review", "ICLR", "NeurIPS", "ICML", "TMLR", "academic publishing", "double-blind review", "meta-review", "rebuttal", "openreview-mcp", "AGPL-3.0", "MIT license", "openreview-expertise", "openreview-web", "Andrew McCallum", "UMass Amherst IESL"]
cardImage: "./cover.webp"
cardImageAlt: "OpenReview platform overview cover featuring the official academic paper forum interface and open peer review workflow"
readTime: "15 min read"
featured: false
author: "Alex.Hsiao"
---

# OpenReview Explained: Architecture, Review Workflows, API v2, and Ecosystem Guide

If you follow modern machine learning, computer vision, natural language processing, or robotics research, **OpenReview** is almost certainly where you read the actual history of a paper—not just the polished camera-ready PDF, but the skeptical reviewer questions, the author rebuttals, the revised experiments, and the final **meta-review** (the area chair's synthesis explaining why a paper was accepted or rejected). Built as an open-source, API-first publishing and peer-review infrastructure, OpenReview has grown from a 2013 workshop prototype into the operational backbone for **874 top-level venue host groups** registered in its live **API v2** (**RESTful JSON** endpoint at `api2.openreview.net/groups?id=host`). This guide breaks down how OpenReview works across both research and engineering perspectives: its mission and origins, its seven open-science pillars, how flagship conferences configure different openness policies, the five-stage peer-review workflow, the six-object API v2 data model, all 12 official GitHub repositories, a working `openreview-py` quickstart, and a full glossary of academic and platform terminology.

<p class="mfig-source-note"><strong>Primary Sources:</strong> Official Platform: <a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a> · Mission &amp; Team: <a href="https://openreview.net/about" target="_blank" rel="noopener noreferrer">OpenReview About &amp; Mission</a> · Source Organization: <a href="https://github.com/openreview" target="_blank" rel="noopener noreferrer">OpenReview GitHub</a>.</p>

## 1. Mission, Origins, and the Seven Pillars

OpenReview's official mission centers on *"promoting openness in scientific communication, particularly the peer review process."* Unlike traditional closed-door editorial systems where reviews vanish into private email threads, OpenReview treats every submission, review, comment, decision, and revision as a structured, versioned, permission-controlled object in a public or semi-public graph.

### Origins & Nonprofit Governance

- **Academic Roots (2013):** OpenReview originated in **Andrew McCallum's** **IESL** (Information Extraction and Synthesis Laboratory) at the **University of Massachusetts Amherst**. Its foundational design was presented at the **ICML 2013 Peer Review Workshop** in the paper [OpenReview: An Open Peer Review System](https://openreview.net/forum?id=xf0zSBd2iufMg) (forum ID `xf0zSBd2iufMg`).
- **Open-Source History:** The official [OpenReview GitHub organization](https://github.com/openreview) was created on **June 16, 2013** (`2013-06-16`), reflecting more than a decade of continuous engineering.
- **Legal Nonprofit & Diversified Funding:** OpenReview operates as a mission-driven nonprofit initiative—supported through fiscal sponsorship and the **OpenReview Foundation** alongside **CS&S** (Code for Science & Society) governance frameworks—with diversified philanthropic and community funding listed on [OpenReview Sponsors](https://openreview.net/sponsors), including foundation support (such as the Chan Zuckerberg Initiative, **CZI**, and the Alfred P. Sloan Foundation) plus conference and institutional sponsors.

### The Seven Pillars of OpenReview

The platform organizes its capabilities around seven interconnected pillars of **open science** (research practices that make scholarly outputs, data, and evaluation transparent and reusable):

| Pillar | What It Provides in Practice |
| :--- | :--- |
| **1. Open Peer Review** | Configurable review transparency—from fully public signed reviews to **double-blind** (neither author nor reviewer knows the other's identity) reviews released only after decision |
| **2. Open Publishing** | Permanent, citable hosting for conference papers, workshop submissions, journal articles (e.g., **TMLR**), and camera-ready PDFs with **DOI** (Digital Object Identifier) and **CC BY 4.0** (Creative Commons Attribution 4.0) compatibility |
| **3. Open Discussion** | Threaded paper forums where authors, assigned reviewers, area chairs, and (when enabled by the venue) the wider public can post comments and rebuttals |
| **4. Open Directory** | Persistent researcher **Profiles** linking institutional affiliations, publication histories, **ORCID** (Open Researcher and Contributor ID), and **DBLP** (computer science bibliography) records |
| **5. Open Recommendations** | Expertise modeling and paper-to-reviewer affinity scoring powered by `openreview-expertise` and `openreview-matcher` to reduce arbitrary assignments |
| **6. Open API** | Programmatic **REST** (Representational State Transfer) access returning structured **JSON** (JavaScript Object Notation) through API v2 (`api2.openreview.net`) for venues, scripts, and downstream research |
| **7. Open Source** | Publicly auditable client libraries, web frontend, expertise modeling, validation tools, and **MCP** (Model Context Protocol) integration under the `openreview` GitHub organization |

<figure class="mfig"><img src="/images/openreview-platform/fig01-paper-forum.avif" alt="Desktop screenshot of an OpenReview paper forum UI on TMLR showing paper title, authors, abstract, PDF link, and structured peer-review discussion threads" width="1200" height="675" loading="lazy" /><figcaption>Figure 1: Desktop view of an OpenReview paper forum (<strong>TMLR</strong> — Transactions on Machine Learning Research), showing structured metadata, PDF access, and threaded review/discussion records. Source: <a href="https://openreview.net/group?id=TMLR" target="_blank" rel="noopener noreferrer">OpenReview TMLR</a>.</figcaption></figure>

## 2. Scale, Flagship Venues, and Openness Policies

Querying the live API v2 host registry (`https://api2.openreview.net/groups?id=host`) returns **874 top-level venue host groups**—spanning flagship AI conferences, rolling journals, specialty workshops, and university seminars. It is worth noting that "OpenReview" does not impose a single rigid review policy: each venue configures its own visibility, anonymity, and release schedule.

### Flagship Venues Hosted on OpenReview

| Venue | Full Name / Domain | Typical Openness & Identity Model | Contextual Scale Note* |
| :--- | :--- | :--- | :--- |
| **[ICLR](https://openreview.net/group?id=ICLR.cc)** | International Conference on Learning Representations (Deep Learning) | **Open peer review:** All submissions, reviews, rebuttals, and decisions are public (including rejected/withdrawn papers); reviewers remain anonymous | ICLR 2024: ~7,300 submissions (~31% acc.); ICLR 2025: 8,500+ submissions |
| **[NeurIPS](https://openreview.net/group?id=NeurIPS.cc)** | Neural Information Processing Systems (ML / AI) | **Selective openness:** Double-blind review; accepted papers and their reviews are published, while rejected papers remain private unless authors opt in | NeurIPS 2024: ~15,671 submissions (~25.8% acc.) |
| **[ICML](https://openreview.net/group?id=ICML.cc)** | International Conference on Machine Learning | **Selective openness:** Double-blind review; accepted papers and reviews are made public (with venue-configured opt-in/out rules for revisions) | ICML 2024: 9,653 submissions (~30.5% acc.) |
| **[TMLR](https://openreview.net/group?id=TMLR)** | Transactions on Machine Learning Research (Rolling Journal) | **Fully open rolling review:** Public submissions, reviews, and Action Editor decisions; emphasis on technical soundness over hype | Continuous rolling submissions year-round |
| **AAAI** | Association for the Advancement of Artificial Intelligence | Double-blind conference hosting and workflow management via OpenReview | Large multi-track AI conference |
| **ACL / NAACL / EMNLP** | **ACL** (Association for Computational Linguistics), **NAACL** (North American Chapter of the ACL), and **EMNLP** (Empirical Methods in Natural Language Processing) — flagship NLP venues | Used across main tracks, workshops, and/or ARR (ACL Rolling Review) integrations depending on year | Thousands of NLP papers annually |
| **CVPR** | Conference on Computer Vision and Pattern Recognition | Select tracks, workshops, and conference tooling hosted within the ecosystem | Major computer vision flagship |
| **CoRL** | Conference on Robot Learning | **Open peer review:** Public reviews, rebuttals, and decisions on OpenReview | Leading robot learning venue |
| **COLM** | Conference on Language Modeling | **Open peer review:** Dedicated language-modeling venue with public forums | Fast-growing LLM research conference |
| **RSS** | Robotics: Science and Systems | Double-blind / venue-configured peer review for robotics | Core robotics theory & systems venue |
| **KDD** | Knowledge Discovery and Data Mining | Multi-track data mining conference workflows | Major data science flagship |
| **UAI** | Uncertainty in Artificial Intelligence | Probabilistic ML and causal inference venue hosted on OpenReview | Core ML theory & stats conference |
| **AISTATS** | Artificial Intelligence and Statistics | Statistical ML conference using OpenReview submission/review pipelines | Core AI/statistics venue |

*\*Contextual community statistics: The submission counts and acceptance rates listed for ICLR 2024/2025, NeurIPS 2024, and ICML 2024 are widely reported **contextual community figures** illustrating platform scale rather than live real-time API v2 counters. Always verify specific year totals on the respective venue's official page via [OpenReview Venues](https://openreview.net/venues).*

<figure class="mfig"><img src="/images/openreview-platform/fig02-mobile-forum.avif" alt="Mobile responsive screenshot of an OpenReview paper forum showing compact typography, action buttons, and vertical review thread layout" width="430" height="932" loading="lazy" /><figcaption>Figure 2: Mobile-responsive layout of an OpenReview paper forum, illustrating how metadata, PDF actions, and nested review threads adapt to narrow viewports. Source: <a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a>.</figcaption></figure>

### Why Openness Policies Differ Across Venues

A common misconception is that every paper hosted on OpenReview has public reviews for rejected drafts. In reality, **venue policy determines visibility**:

- **Full-Transparency Model (e.g., ICLR, TMLR, CoRL):** Even rejected and withdrawn submissions remain visible on the forum alongside their reviews and **meta-reviews**. This prevents "venue shopping" without addressing flaws and turns the review archive into a permanent educational resource.
- **Accepted-Only Public Model (e.g., NeurIPS, ICML):** Reviews run under strict **double-blind** privacy during evaluation. Once decisions post, accepted papers and their reviews become public, while rejected submissions typically stay confidential to protect authors' future submissions.

## 3. The 5-Stage Conference Review Workflow

Behind every conference portal lies a coordinated state machine driven by **Program Chairs (PC)**, **Senior Area Chairs (SAC)**, **Area Chairs (AC)**, **Reviewers**, and **Authors**. Because modern flagship venues process 7,000–15,000+ papers on tight six-month calendars, OpenReview automates role permissions, conflict detection, and deadline gates across five core stages.

<figure class="mfig"><img src="/images/openreview-platform/fig03-review-workflow.svg" alt="Monochrome five-stage OpenReview conference workflow diagram showing Submission and COI, Expertise and Bidding, Peer Review, Rebuttal and Discussion, and Meta-Review and Decision" width="840" height="300" loading="lazy" /><figcaption>Figure 3: The five-stage OpenReview conference review workflow—from double-blind submission and COI filtering through expertise-based bidding, structured peer review, author rebuttal, and final meta-review/decision. Diagram: Dev Artisan Journal.</figcaption></figure>

1. **Submission & COI Filtering:** Authors upload PDFs, abstracts, and supplementary artifacts while verifying **Profile** metadata. OpenReview automatically computes **COI** (**Conflict of Interest**) relations—flagging shared institutional email domains, recent co-authorships (from DBLP/OpenReview profiles), and declared advisor/student ties so conflicted reviewers can never see or judge the paper.
2. **Expertise Modeling, Affinity Scores & Bidding:** Using `openreview-expertise`, the platform calculates **affinity scores** (numerical relevance estimates comparing paper text embeddings/keywords against each reviewer's past publications). Reviewers then complete **bidding** (indicating *eager*, *willing*, or *not willing* preferences on candidate papers). Finally, `openreview-matcher` solves a constrained optimization problem that maximizes total affinity while enforcing load limits, diversity rules, and zero COIs.
3. **Independent Peer Review:** Assigned reviewers submit structured evaluations covering summary, strengths, weaknesses, questions, soundness, presentation, contribution, overall rating, and confidence. Under **double-blind** rules, reviewer identities remain hidden from authors and the public, while author identities stay hidden from reviewers.
4. **Author Rebuttal & Interactive Discussion:** Authors read the initial reviews and submit a **rebuttal**—clarifying misunderstandings, adding requested ablations, or revising the manuscript PDF (when permitted). Reviewers and ACs then discuss the paper in a private or public thread and may update scores based on new evidence.
5. **Meta-Review, Calibration & Final Decision:** Each **AC** synthesizes the reviews and discussion into a **meta-review** (weighing technical merit, review quality, and consensus) and recommends *Accept (Oral / Spotlight / Poster)* or *Reject*. **SACs** and **PCs** calibrate decisions across tracks to maintain consistent standards before publishing final notifications and camera-ready PDFs.

## 4. The API v2 6-Object Data Model

What makes OpenReview uniquely extensible—allowing one platform to run tiny 20-paper workshops and 15,000-paper AI conferences without hard-coded database tables per venue—is its **six-object graph data model** exposed through API v2 (`https://api2.openreview.net`).

<figure class="mfig"><img src="/images/openreview-platform/fig04-api-v2-data-model.svg" alt="Monochrome architecture diagram of the OpenReview API v2 six-object data model showing Groups, Invitations, Notes, Edits, Edges, and Profiles with their relationships" width="840" height="310" loading="lazy" /><figcaption>Figure 4: The six core primitives of OpenReview API v2 (<code>api2.openreview.net</code>): Groups (roles &amp; permissions), Invitations (schemas &amp; rules), Notes (papers &amp; reviews), Edits (version history), Edges (assignments &amp; scores), and Profiles (researcher identities). Diagram: Dev Artisan Journal.</figcaption></figure>

| API v2 Object | Role in the Graph | Concrete Conference Example |
| :--- | :--- | :--- |
| **`Note`** | Core content document (immutable once superseded by edits), carrying a structured JSON `content` dictionary, `readers`, `writers`, and `signatures` | A paper submission, an official review, a rebuttal comment, a meta-review, or a final decision |
| **`Invitation`** | Defines *who* can create/edit an object, *when* (start/expiry timestamps), and *what JSON schema* (`content` fields) it must satisfy | `ICLR.cc/2025/Conference/-/Submission` or `.../Submission123/-/Official_Review` |
| **`Group`** | Hierarchical identity and permission container listing `members`, `readers`, `writers`, and `signatories` | `ICLR.cc/2025/Conference/Reviewers`, `.../Submission123/Authors`, or the top-level `host` group (874 members) |
| **`Edge`** | Typed, weighted, directional link connecting a `head` (e.g., paper ID) to a `tail` (e.g., reviewer ID) without mutating the `Note` itself | A reviewer `Affinity_Score` (`weight: 0.87`), a `Bid` (`label: "Very High"`), or a `Conflict` |
| **`Edit`** | Append-only revision record capturing exact mutations applied to a `Note`, `Group`, or `Invitation` for full auditability | Uploading a revised PDF during rebuttal or updating an initial review score after author response |
| **`Profile`** | Canonical researcher identity (`~First_Last1`) storing verified emails, names, affiliations, career history, ORCID, and DBLP links | Linking a reviewer's historical publications to `openreview-expertise` for affinity scoring |

## 5. Official GitHub Ecosystem (All 12 Repositories)

Every public repository under the [OpenReview GitHub organization](https://github.com/openreview) serves a distinct slice of the publishing, matching, or developer workflow. Below is the complete snapshot of all **12 repositories** verified via the GitHub API:

| Repository | Stars | Primary Lang | License | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| **[openreview-py](https://github.com/openreview/openreview-py)** | 279 | Python | MIT | Official Python client library for OpenReview API v1 &amp; v2 (read submissions, automate venue setup, export reviews) |
| **[openreview-web](https://github.com/openreview/openreview-web)** | 73 | JavaScript | AGPL-3.0 | Official web frontend interface powering OpenReview.net |
| **[openreview-expertise](https://github.com/openreview/openreview-expertise)** | 51 | Python | MIT | Paper-to-reviewer expertise modeling and affinity-score generation |
| **[openreview](https://github.com/openreview/openreview)** | 39 | — | None specified | Most recent official OpenReview documentation source repository |
| **openreview-matcher** | 23 | Python | None specified | Constraint-based paper-reviewer assignment solver |
| **openreview-scripts** | 13 | Python | None specified | Operational and conference-administration helper scripts |
| **[openreview-mcp](https://github.com/openreview/openreview-mcp)** | 9 | Python | None specified | Official **MCP** (Model Context Protocol) server implementation for agentic workflows (created Sep 2025) |
| **[openreview-js](https://github.com/openreview/openreview-js)** | 5 | JavaScript | MIT | Official Node.js / JavaScript client library for OpenReview's API |
| **open-meta-extraction** | 2 | HTML | None specified | Metadata extraction tooling and templates |
| **pdf-ref-resolver** | 2 | TypeScript | None specified | Automated reference/citation resolver for uploaded PDFs |
| **dblp-rdf-service** | 1 | Python | None specified | Integration service translating DBLP bibliography **RDF** (Resource Description Framework, a linked-data graph format) feeds |
| **latex-validation** | 0 | TypeScript | None specified | Validation utilities for LaTeX submission bundles |

Notice the licensing split—an important practical detail for organizations evaluating reuse:

- **Client &amp; modeling libraries (`openreview-py`, `openreview-js`, `openreview-expertise`) use the permissive `MIT` license**, meaning you can freely embed them in internal research pipelines, dashboards, or commercial tooling with attribution.
- **The web UI (`openreview-web`) uses `AGPL-3.0` (GNU Affero General Public License v3.0)**, a strong copyleft license requiring that if you modify and run it as a network service, you must also release your modified source code under the same license.

## 6. Quickstart: Reading Public Submissions with `openreview-py`

You do **not** need an API key or account to read public submissions, reviews, or venue lists from API v2 (`https://api2.openreview.net`). Install the official client from PyPI (`pip install openreview-py` or `uv add openreview-py`) and query a public venue such as `TMLR`:

```python
import openreview

# Connect anonymously to OpenReview API v2 (no credentials needed for public data)
client = openreview.api.OpenReviewClient(
    baseurl="https://api2.openreview.net"
)

# 1) Check how many top-level venue host groups are registered
host_group = client.get_group("host")
print(f"Registered venue host groups: {len(host_group.members)}")

# 2) Fetch up to 5 recent public TMLR submissions
submissions = client.get_notes(
    invitation="TMLR/-/Submission",
    limit=5,
)

for note in submissions:
    title = note.content.get("title", {}).get("value", "Untitled")
    authors = ", ".join(note.content.get("authors", {}).get("value", []))
    print(f"- [{note.id}] {title} — {authors}")
```

### Practical Tips &amp; Honest Caveats

- **API v2 `content` nesting:** Unlike legacy API v1 (where `note.content["title"]` was a plain string), API v2 wraps each field in a dictionary such as `{"value": "..."}` so per-field metadata and permissions can be tracked cleanly.
- **Rate limits &amp; respectful scraping:** For large archival harvests across thousands of papers, use `client.get_all_notes(...)` carefully, cache responses locally, and avoid tight unthrottled polling loops.
- **Documentation access note:** At the time of writing, the standalone `docs.openreview.net` subdomain sits behind a bot-protection gate for automated requests. Instead, bookmark the two verified, open primary references: the [openreview documentation GitHub repo](https://github.com/openreview/openreview) and the [openreview-py ReadTheDocs manual](https://openreview-py.readthedocs.io/en/latest/).
- **Agentic access via MCP:** If you want an LLM coding or literature-review agent to query papers, forums, and venue metadata cleanly through tool calls, explore the official [openreview-mcp repository](https://github.com/openreview/openreview-mcp).
- **Venue policy check:** Always check each venue's specific invitation names and visibility settings before assuming rejected submissions or reviewer scores are public.

## 7. Glossary &amp; Terminology Reference

| Term / Abbreviation | Meaning &amp; Role in OpenReview |
| :--- | :--- |
| **Open Peer Review** | Evaluation model where review reports, author responses, and editorial decisions are publicly accessible (often with anonymous reviewers, or signed identities depending on the venue) |
| **Double-blind / Single-blind / Open identity** | **Double-blind:** authors and reviewers do not see each other's names. **Single-blind:** reviewers see authors, but authors do not see reviewers. **Open identity:** both sides are named publicly |
| **Rebuttal** | The structured author response submitted after initial reviews, addressing questions, reporting new experiments, and correcting misunderstandings before the final decision |
| **Meta-review** | An Area Chair's concise synthesis summarizing review consensus, weighing rebuttal evidence, and justifying the final accept/reject recommendation |
| **PC / SAC / AC** | **Program Chair** (overall conference lead), **Senior Area Chair** (oversees a cluster of ACs and calibrates standards), and **Area Chair** (manages review quality and writes meta-reviews for a batch of papers) |
| **COI (Conflict of Interest)** | A relationship (shared institution, recent co-author, advisor/advisee, or personal tie) that disqualifies a reviewer or AC from evaluating a specific paper |
| **Affinity Score &amp; Bidding** | **Affinity Score:** automated textual similarity score estimating how well a reviewer's expertise matches a paper. **Bidding:** the manual phase where reviewers mark papers they want or decline to review |
| **API v2 / REST / JSON** | OpenReview's current programmatic interface (`api2.openreview.net`), exposing HTTP **REST** (Representational State Transfer) endpoints that exchange structured **JSON** (JavaScript Object Notation) objects |
| **DOI** | **Digital Object Identifier**—a persistent, globally unique identifier assigned to scholarly articles so citations never break when URLs change |
| **CC BY 4.0** | **Creative Commons Attribution 4.0**—a widely used open-access license permitting sharing and adaptation of scholarly works as long as original authors are credited |
| **Note / Invitation / Edge / Group / Profile / Edit** | The six core API v2 graph primitives representing documents, schemas/permissions, weighted links, role containers, researcher identities, and immutable revision logs |
| **MCP (Model Context Protocol)** | An open standard allowing AI assistants and agent frameworks to connect to external data sources and tools (implemented by `openreview-mcp`) |
| **AGPL-3.0 vs. MIT** | **MIT:** permissive license allowing broad reuse with attribution (`openreview-py`, `openreview-js`, `openreview-expertise`). **AGPL-3.0:** strong network copyleft license requiring source disclosure for modified hosted services (`openreview-web`) |
| **DBLP / ORCID** | **DBLP:** open computer science bibliography database. **ORCID:** persistent non-proprietary digital identifier disambiguating researchers who share similar names |

<p class="mfig-source-note"><strong>Complete Verified Primary References:</strong> Platform: <a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a> · <a href="https://openreview.net/about" target="_blank" rel="noopener noreferrer">About &amp; Mission</a> · <a href="https://openreview.net/venues" target="_blank" rel="noopener noreferrer">Venues Directory</a> · <a href="https://openreview.net/sponsors" target="_blank" rel="noopener noreferrer">Sponsors</a> · Origin Paper (ICML 2013): <a href="https://openreview.net/forum?id=xf0zSBd2iufMg" target="_blank" rel="noopener noreferrer">OpenReview: An Open Peer Review System</a> · Flagship Venues: <a href="https://openreview.net/group?id=TMLR" target="_blank" rel="noopener noreferrer">TMLR</a> · <a href="https://openreview.net/group?id=ICLR.cc" target="_blank" rel="noopener noreferrer">ICLR.cc</a> · <a href="https://openreview.net/group?id=NeurIPS.cc" target="_blank" rel="noopener noreferrer">NeurIPS.cc</a> · <a href="https://openreview.net/group?id=ICML.cc" target="_blank" rel="noopener noreferrer">ICML.cc</a> · Code &amp; Docs: <a href="https://github.com/openreview" target="_blank" rel="noopener noreferrer">OpenReview GitHub Org</a> · <a href="https://github.com/openreview/openreview" target="_blank" rel="noopener noreferrer">openreview (Docs Repo)</a> · <a href="https://github.com/openreview/openreview-py" target="_blank" rel="noopener noreferrer">openreview-py</a> (<a href="https://openreview-py.readthedocs.io/en/latest/" target="_blank" rel="noopener noreferrer">ReadTheDocs</a>) · <a href="https://github.com/openreview/openreview-web" target="_blank" rel="noopener noreferrer">openreview-web</a> · <a href="https://github.com/openreview/openreview-expertise" target="_blank" rel="noopener noreferrer">openreview-expertise</a> · <a href="https://github.com/openreview/openreview-mcp" target="_blank" rel="noopener noreferrer">openreview-mcp</a> · <a href="https://github.com/openreview/openreview-js" target="_blank" rel="noopener noreferrer">openreview-js</a>.</p>
