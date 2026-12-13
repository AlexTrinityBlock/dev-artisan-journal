---
title: "Apsor Archive: A Self-Hosted Family Memory House Kept by Six AI Librarians"
description: "Inside Apsor Archive (AlexTrinityBlock/apsor-archive), a self-hosted Docker Compose memory library built on FastAPI, React, PostgreSQL Row-Level Security, pgvector, RustFS, and local-first embeddings—with six porcelain librarians who cite every passage."
pubDate: 2026-12-06T23:24:03+01:00
category: "Projects"
tags: ["Apsor Archive", "Portfolio", "Self-Hosted", "Docker Compose", "PostgreSQL", "pgvector", "RAG", "AI Agents"]
keywords: ["Apsor Archive", "FastAPI", "PostgreSQL Row-Level Security", "pgvector", "RustFS", "Local-First RAG", "Docker Compose", "Multi-Agent Systems", "AI Engineer", "Full Stack AI Engineer"]
featured: true
author: "Alex Trinity"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover featuring Apsor Archive's Dinner of Recipes illustration and Vellum emblem"
---

Personal archives rarely fit neatly into public cloud chatbots. Family recipes, scanned letters, travel notes, warranties, and studio notebooks accumulate across folders for years, yet most AI tools either upload everything to third-party servers or answer questions with fluent guesses instead of verifiable sources. [**Apsor Archive**](https://github.com/AlexTrinityBlock/apsor-archive) (`AlexTrinityBlock/apsor-archive`) is a self-hosted Docker Compose memory house built for families and small teams: you keep your files on your own hardware, and six aeon-porcelain librarians index, organize, and answer questions with exact passage receipts.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive on GitHub</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">Apsor Archive README</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">Apsor Archive Architecture Guide</a></p>

<figure class="mfig-frame">
<img src="/images/apsor-archive/fig01-dinner.avif" alt="The Dinner of Recipes illustration showing the six porcelain librarians—Vellum, Atlas, Herbaria, Horologe, Nocturne, and Quill—gathered around a long oak table" width="1200" height="800" loading="eager" />
<figcaption>FIG 01 // The Dinner of Recipes: all six aeon-porcelain librarians—Vellum, Atlas, Herbaria, Horologe, Nocturne, and Quill—gathered at the long oak table of Apsor Archive.</figcaption>
</figure>

## A Quiet Library Where Answers Come with Receipts

The core design principle behind Apsor Archive is **Answers with receipts**. Rather than treating retrieval as an invisible prompt-stuffing step, every response from a librarian is grounded in retrieved document chunks and linked back to the underlying file using inline passage citations (`[file:id#chunk]`). If the archive holds no matching record, the librarian is instructed to tell you the shelf is empty rather than improvising an answer.

<figure class="mfig-frame">
<img src="/images/apsor-archive/fig02-chat.avif" alt="Main Archive Studio chat interface showing Vellum answering a question with inline retrieved passage citations" width="1200" height="750" loading="lazy" />
<figcaption>FIG 02 // Main Archive Studio: Vellum responds inside the conversation pane while citing exact retrieved passages ([file:id#chunk]) from the private library.</figcaption>
</figure>

Uploaded documents, notes, and images live in a private file library with instant thumbnails and versioned object storage. Conversations and extracted memories remain searchable alongside the raw files, so a family recipe or technical note uploaded months ago stays connected to the questions asked around it.

<figure class="mfig-frame">
<img src="/images/apsor-archive/fig03-library.avif" alt="Private file library view displaying uploaded documents with instant thumbnails and versioned storage" width="1080" height="675" loading="lazy" />
<figcaption>FIG 03 // Private File Library: uploaded files are stored with versioned object keys and rendered with instant thumbnails for quick visual browsing.</figcaption>
</figure>

## Six Porcelain Librarians, One Shared Archive

Instead of a single generic assistant persona, Apsor Archive lets each member choose from six aeon-porcelain librarians. Each companion inhabits a different wing of the house and brings a distinct voice and editorial temperament—yet all six read from the same underlying archive and share your conversation and memory history:

| Librarian | Wing | Role & Temperament |
| :--- | :--- | :--- |
| **Vellum** | East Wing | Calm, methodical archivist focused on clean citations and cross-referencing |
| **Atlas** | Map Room | Spatial and itinerary-minded keeper for places, trips, and logistics |
| **Herbaria** | Glasshouse | Warm, observant caretaker suited to recipes, botanicals, and household lore |
| **Horologe** | Clock Gallery | Timeline-oriented keeper for dates, milestones, warranties, and schedules |
| **Nocturne** | Observatory | Reflective evening companion for journals, essays, and long-form notes |
| **Quill** | Scriptorium | Crisp editor focused on drafts, correspondence, and structured summaries |

<figure class="mfig-frame">
<img src="/images/apsor-archive/fig04-companion.avif" alt="Companion selection interface showing the six librarian wings, distinct personalities, and shared archive history" width="900" height="900" loading="lazy" />
<figcaption>FIG 04 // Companion Picker: switching between Vellum, Atlas, Herbaria, Horologe, Nocturne, and Quill changes the wing and persona while preserving the shared archive.</figcaption>
</figure>

Beyond raw file search, the **Memories** view surfaces distilled recollections alongside related memories and citation-backed recall, giving families and small teams a way to browse what the archive has learned without losing the link to primary documents.

<figure class="mfig-frame">
<img src="/images/apsor-archive/fig05-memories.avif" alt="Memories view showing distilled recollections, related memories, and citation-backed recall" width="1080" height="675" loading="lazy" />
<figcaption>FIG 05 // Memories View: distilled entries surface related memories while keeping every recall anchored to its source citations.</figcaption>
</figure>

## System Architecture: PostgreSQL as the Source of Truth

Apsor Archive runs as a self-contained **Docker Compose** stack designed for predictable operation on a home server, NAS, or small VPS:

1. **Ingress & Frontend:** The browser loads a **React** single-page application served behind **Cloudflare Tunnel** or **Caddy** on port `8080`.
2. **Application & Worker Tier:** A **FastAPI** `api` service handles authentication, uploads, search, and Server-Sent Events (SSE) streaming, while a dedicated background `worker` executes document parsing, chunking, thumbnail generation, and embedding jobs.
3. **PostgreSQL (`pgvector` + RLS + Durable Queue):** PostgreSQL acts as the single source of truth for users, files, chunks, vectors, memories, and the durable `file_ingest_job` queue.
4. **Valkey & RabbitMQ:** **Valkey** provides fast caching and real-time SSE progress hints during ingestion, while **RabbitMQ** delivers lightweight wake-up nudges to the `worker` whenever new jobs are queued in PostgreSQL.
5. **Object Storage:** Uploaded binaries and thumbnails are stored in bundled **RustFS** by default (S3-compatible, Apache-2.0), with drop-in support for **Cloudflare R2**, **Amazon S3**, or **local disk** storage.

Because `file_ingest_job` lives inside PostgreSQL alongside the file metadata, ingestion state stays transactionally consistent even if the message broker restarts—RabbitMQ simply wakes workers up immediately instead of making them poll.

## Local-First Hybrid Search

Privacy-sensitive archives should not have to send every family document to an external embedding API just to index a folder. Apsor Archive defaults to **`blink-multilingual-64M`** running locally on CPU (`~550 MiB` memory footprint, zero external API calls), paired with keyword re-ranking for **hybrid search** across multilingual text.

When hardware or workload requirements differ, the Compose setup swaps embedding backends cleanly via overlay files:

- **Default CPU local embeddings:** `blink-multilingual-64M` for fast, low-memory multilingual indexing with no external network calls.
- **Stronger local model:** `docker-compose.embedding-a8m.yml` for higher-capacity local semantic retrieval when more RAM/compute is available.
- **External OpenAI-compatible API:** `docker-compose.embedding-external.yml` for teams that prefer pointing embeddings at a hosted or self-hosted OpenAI-compatible endpoint.

## Database-Enforced Isolation & Quick Start

Multi-user isolation in Apsor Archive is enforced inside PostgreSQL itself rather than relying solely on application-layer `WHERE` clauses. The API and worker connect through a non-login **`apsor_app`** role and set **`app.user_id`** and **`app.user_role`** session variables on each request, allowing **PostgreSQL Row-Level Security (RLS)** policies to isolate every account's files, chunks, conversations, and memories at the database boundary. Session tokens are stored as **SHA-256** hashes rather than plaintext credentials.

Getting a local instance running takes two commands from the repository root:

```bash
./start.sh setup
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
```

The interactive `./start.sh setup` script generates local secrets and environment configuration, and the Compose overlay brings up the React frontend, FastAPI `api`, `worker`, PostgreSQL (`pgvector`), Valkey, RabbitMQ, RustFS, and Caddy on port `8080`. Apsor Archive is released under the **MIT license** (`© 2026 Wei-Chun, Hsiao`).

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive on GitHub</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">Apsor Archive README</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">Apsor Archive Architecture Guide</a></p>
