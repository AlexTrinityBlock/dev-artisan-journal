---
title: "Inside Hugging Face's Fall 2026 State of Open Source Report: Frontier Parity, Agents, Sovereign AI, and the Robotics Surge"
description: "A comprehensive breakdown of Hugging Face's Fall 2026 ecosystem report—covering 3M+ models, 1M+ datasets, 1.5M+ Spaces, open models trailing proprietary systems by 2–5 months at ~1/10th the cost, coding agents, sovereign AI, a 15x robotics surge, and all 34 official AVIF figures."
pubDate: 2026-12-02T16:24:41+01:00
category: "AI"
tags: ["Hugging Face", "Open Source AI", "Ecosystem Report", "Robotics", "AI Evaluations", "Sovereign AI"]
keywords: ["Hugging Face", "State of Open Source 2026", "Open Source AI", "Sovereign AI", "Coding Agents", "Robotics Datasets", "AI Evaluations", "LLMOps", "AI Engineer", "Machine Learning Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "18 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official cover illustration for Hugging Face's State of Open Source Fall 2026 report showing the mascot in a knit beanie beside an analytics dashboard"
---

# Inside Hugging Face's Fall 2026 State of Open Source Report: Frontier Parity, Agents, Sovereign AI, and the Robotics Surge

On November 30, 2026, Hugging Face published its latest ecosystem deep dive, examining how open-weight models, open datasets, agentic workflows, sovereign AI initiatives, and physical-AI robotics have evolved since [Summer 2026](https://huggingface.co/blog/state-of-open-models-summer-2026), [Spring 2026](https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026), and [2025](https://huggingface.co/blog/evijit/hf-hub-ecosystem-overview). Because the pace of releases has accelerated so sharply, the report combines on-Hub telemetry with off-platform benchmarks, research publications, and open-harness traffic to capture the full picture.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-fall-2026" target="_blank" rel="noopener noreferrer">State of Open Source on Hugging Face: Fall 2026</a> — published November 30, 2026 by Ian Reynolds, Avijit Ghosh, Brigitte Tousignant, Adina Yakefu, and Irene Solaiman.</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">FALL 2026 REPORT // AT A GLANCE</span>
    <p class="mfig-lead-kicker">Open-source AI has moved from catching up on chatbots to competing on cost, agents, sovereignty, and physical-world data.</p>
    <h3 class="mfig-lead-title">Three structural shifts define the Fall 2026 Hugging Face ecosystem.</h3>
    <p class="mfig-lead-sub">Hub scale, frontier economics, and domain expansion beyond text are converging simultaneously.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg></div>
      <div class="mfig-tag">01 / HUB SCALE &amp; PARITY</div>
      <h4>3M+ models at ~1/10th the cost</h4>
      <p>The Hub now hosts 3M+ public models, 1M+ datasets, and 1.5M+ Spaces, while leading open releases trail proprietary frontier scores by just 2–5 months.</p>
      <div class="mfig-meta">~2M NEW REPOS IN 10 MONTHS</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg></div>
      <div class="mfig-tag">02 / AGENTS &amp; SOVEREIGNTY</div>
      <h4>First-class coding agents &amp; national models</h4>
      <p>Agent-tagged clients created 1 in 7 new repositories in September, while sovereign initiatives across France, South Korea, and Switzerland scale open adoption.</p>
      <div class="mfig-meta">MCP · HARNESSES · APERTUS</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg></div>
      <div class="mfig-tag">03 / BEYOND CHATBOTS</div>
      <h4>15x surge in robotics &amp; evaluations</h4>
      <p>Both robotics and evaluation datasets grew 15-fold year over year, with robotics climbing from 40th of ~50 tasks in 2022 to 2nd overall in 2026.</p>
      <div class="mfig-meta">LEROBOT · SCIENCE · EVALS</div>
    </div>
  </div>
</section>

Four headline takeaways frame the entire Fall 2026 report:

- **Record-speed adoption led by Chinese open labs:** Qwen's `Qwen3.8-27B` earned more than 13,000 likes in its first month—the fastest uptake of any model release ever—and passed 18,000 within three months. The majority of the most-liked open models now come from labs based in China (Qwen, Kimi, DeepSeek), while open models overall trail the proprietary frontier by only a few months at roughly a tenth of the cost.
- **A resurgent Western open frontier:** Thinking Machines, Mistral, Meta, NVIDIA, and Reflection launched a fall wave of community favorites that accumulated likes and downloads rapidly.
- **Sovereignty and open source as default partners:** Flagship releases from Mistral in France, Apertus in Switzerland, and South Korea's national champions demonstrate how governments and regional consortia rely on open weights for local control.
- **Expansion far beyond chatbots:** Both robotics datasets and evaluation datasets on Hugging Face grew 15-fold in a single year, alongside surging scientific and cybersecurity releases.

---

## 1. Open Source Growth & Frontier Parity

The Hugging Face Hub's repository growth has reached an unprecedented pace: the platform now hosts **over 3 million public models**, **1 million datasets**, and **1.5 million Spaces**, adding approximately **2 million repositories in just ten months** of 2026.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-01.avif" alt="Chart 1 of Open Source Growth on the Hugging Face Hub showing cumulative expansion toward 3M+ public models, 1M+ datasets, and 1.5M+ Spaces" width="1400" height="816" loading="lazy" />
  <figcaption>Figure 1 — Hub repository growth: public models surpass 3 million as ecosystem velocity accelerates through 2026.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-02.avif" alt="Chart 2 of Open Source Growth detailing dataset repository expansion past 1 million public datasets on the Hub" width="1400" height="816" loading="lazy" />
  <figcaption>Figure 2 — Dataset growth on the Hub: surpassing 1 million public datasets alongside ~2 million total new repositories added in ten months.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-03.avif" alt="Chart 3 of Open Source Growth showing Hugging Face Spaces surpassing 1.5 million hosted applications" width="1400" height="816" loading="lazy" />
  <figcaption>Figure 3 — Spaces growth on the Hub: interactive demos, leaderboards, and agentic apps cross 1.5 million repositories.</figcaption>
</figure>

### How Close Are Open Models to the Frontier?

Across coding and tool-use benchmarks, open models now compete directly with leading proprietary systems while dramatically compressing inference costs. According to [AI World's Composite Leaderboard](https://aileaderboard.franri.dev/scatter?logo=1&color=white&view=date), leading open releases trail proprietary models by roughly **2 to 5 months** to reach comparable scores, depending on the benchmark.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-04.avif" alt="Frontier comparison chart showing open-weight models trailing proprietary systems by 2 to 5 months across composite benchmarks" width="1118" height="658" loading="lazy" />
  <figcaption>Figure 4 — Frontier capability timeline: open releases consistently reach proprietary benchmark parity within a 2–5 month window.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-05.avif" alt="Performance versus token cost chart illustrating open models achieving near-frontier capability at roughly one-tenth the price of proprietary models" width="1110" height="644" loading="lazy" />
  <figcaption>Figure 5 — Capability vs. affordability: open models deliver competitive scores at roughly 1/10th the output-token price.</figcaption>
</figure>

The pricing gap is stark. [GLM-5.2](https://huggingface.co/zai-org/GLM-5.2) [overtook Claude Fable 5 on Design Arena's single-turn HTML web design evaluation](https://notes.designarena.ai/how-glm-5-2-beat-fable-5-at-website-design/) while listing output-token prices at **USD 4.40 per million** versus **USD 50 per million**—essentially one-tenth the cost.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-06.avif" alt="Coding and agentic evaluation comparison across Kimi K3, GLM-5.3, Claude Fable 5, and GPT-5.6 Sol" width="932" height="564" loading="lazy" />
  <figcaption>Figure 6 — Coding and agentic parity: open-weight releases match or approach proprietary systems on standardized software engineering harnesses.</figcaption>
</figure>

Key benchmark numbers cited in the report highlight both the parity and where gaps remain:

- **Coding & general reasoning:** In [Moonshot's published evaluation of Kimi K3](https://huggingface.co/moonshotai/Kimi-K3#3-evaluation-results), the model scores **93.5%** on GPQA Diamond (matching GPT-5.5 and approaching GPT-5.6 Sol's 94.1%) and **88.3%** on Terminal-Bench 2.1 (alongside Claude Fable 5 at 88.0% and GPT-5.6 Sol at 88.8%, though developer-reported terminal runs use different harnesses).
- **Standardized SWE harnesses:** On [DeepSWE's September leaderboard](https://deepswe.datacurve.ai/) (using the same `mini-swe-agent` harness across all models), [GLM-5.3](https://huggingface.co/zai-org/GLM-5.3) and [Kimi K3](https://huggingface.co/moonshotai/Kimi-K3) both resolve **69%** of tasks versus Fable 5's **70%** and overall leaders' **74%**. At the task level, GLM-5.3 averages **USD 3.99 per task** compared with Fable 5's **USD 13.41**—roughly **70% less** for a one-percentage-point difference.
- **Uneven scientific research catch-up:** On October's [Artificial Analysis Intelligence Index v5](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5) (which added Terminal-Bench-Science and a harder CritPt physics subset as 25% of the index), [DeepSeek V4.1 Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017) 1017 and [GLM-5.3](https://huggingface.co/zai-org/GLM-5.3) scored **32 overall** against Claude Opus 5.5's **58**. On Terminal-Bench-Science (70 scientific research workflows), DeepSeek V4.1 Flash 1017 led open-weight models at **13%** versus GPT-6 Astra's **63%**, with most tested open models below 10%. Still, domain-specific progress is closing the gap: on [BioMysteryBench](https://llm-stats.com/benchmarks/biomysterybench), [Kimi K3.1](https://huggingface.co/moonshotai/Kimi-K3.1-Pro) scores **80.6%** against Claude Opus 5.5's **89.3%**, aided by [midtraining with scientific data](https://huggingface.co/spaces/HuggingFaceBio/Carbon-X-Release) and [domain-specific harnesses](https://huggingface.co/blog/dlouapre/physics-intern).

---

## 2. Open Datasets: Robotics & Geospatial Surge

In May 2026, Hugging Face surpassed **1.1 million datasets**. Uploads remain overwhelmingly grassroots: **81%** come from individual users and **19%** from organizations. Yet organizations account for **half of the Hub's 3.8 billion all-time dataset downloads**, which nearly tripled between February 2025 and September 2026.

The standout shift is robotics. Robotics climbed from **40th out of ~50 model tasks in 2022 to 2nd in 2026**, with community-uploaded robot recordings now outnumbering every other task category except text generation.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-07.avif" alt="Ranking chart showing robotics rising from 40th place among ~50 model tasks in 2022 to 2nd place in 2026, behind only text generation" width="1400" height="741" loading="lazy" />
  <figcaption>Figure 7 — The rise of robotics datasets: jumping from 40th place in 2022 to 2nd overall in 2026.</figcaption>
</figure>

Across dataset modalities between August and October 2026, **text** remained largest (**63,199** newly tagged datasets), followed by **tabular** (**48,633**) and **video** (**22,728**). Meanwhile, **geospatial** emerged as the fastest-growing modality, increasing nearly **19-fold year over year**.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-08.avif" alt="Dataset modality breakdown showing text (63,199), tabular (48,633), and video (22,728) new datasets alongside nearly 19x YoY growth in geospatial data" width="964" height="776" loading="lazy" />
  <figcaption>Figure 8 — Dataset modalities on the Hub: text, tabular, and video lead volume, while geospatial datasets grow nearly 19x year over year.</figcaption>
</figure>

---

## 3. What Open Builders Are Using: Likes, Derivatives, Research & Harnesses

### Popularity, Geography, and Like Velocity

Engagement with newly released open models has shifted from gradual accumulation to vertical spikes.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-09.avif" alt="Chart tracking rising Hugging Face model likes across newly launched open-weight models in 2026" width="1400" height="480" loading="lazy" />
  <figcaption>Figure 9 — Record-speed model adoption: newly launched open models accumulate community likes faster than ever in 2026.</figcaption>
</figure>

Geographically, the majority of the most-liked models in 2026 now originate from labs in China, while U.S. models fluctuate in and out of the top tier. Black Forest Labs' `Flux-1` remains a durable favorite, with newer Flux variants and announcements continually lifting engagement on the original repository.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-10.avif" alt="Geographic distribution of the most-liked models on Hugging Face in 2026 showing Chinese labs holding the majority alongside U.S. fluctuations and Flux-1" width="1024" height="768" loading="lazy" />
  <figcaption>Figure 10 — Geographic shift in top-liked models: Chinese labs account for the majority of 2026's most-liked releases.</figcaption>
</figure>

Released in August 2026, [Qwen 3.8 27B](https://huggingface.co/Qwen/Qwen3.8-27B) reached nearly **19,000 likes in under three months** (after passing 13,000 in its first month), becoming the most-liked model on Hugging Face. [Kimi K3](https://huggingface.co/moonshotai/Kimi-K3) (July 2026) posted a similarly vertical first-month curve—contrasting sharply with pre-2026 releases that climbed gradually and plateaued.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-11.avif" alt="Like velocity curves comparing Qwen 3.8 27B (~19k likes in under 3 months) and Kimi K3 vertical growth against earlier plateauing releases" width="1400" height="460" loading="lazy" />
  <figcaption>Figure 11 — First-month like velocity: Qwen 3.8 27B and Kimi K3 exhibit vertical adoption curves compared to prior years.</figcaption>
</figure>

### Derivatives and Academic Research

When builders fine-tune, quantize, or adapt base models, **Qwen** remains the dominant foundation with **over 180,000 derivatives** on the Hub.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-12.avif" alt="Chart of derivative models built on top of base architectures showing Qwen leading with over 180,000 derivatives" width="1400" height="754" loading="lazy" />
  <figcaption>Figure 12 — Derivative model building: Qwen leads the Hub ecosystem with more than 180,000 community derivatives.</figcaption>
</figure>

In academic research, open weights are the clear empirical backbone. Across the latest **NeurIPS, ICLR, and ICML** proceedings, more published papers named open-weight models than closed ones—and **three times as many publications relied exclusively on open-weight models** compared to closed-only models (tracked in [this Hub Space](https://huggingface.co/spaces/irenesolaiman/safety-open-weights-conferences)).

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-13.avif" alt="Academic research usage at NeurIPS, ICLR, and ICML showing 3x more papers using open-weight models exclusively than closed-only models" width="1139" height="613" loading="lazy" />
  <figcaption>Figure 13 — Open models in top ML venues: NeurIPS, ICLR, and ICML papers rely on open-only weights 3x more often than closed-only models.</figcaption>
</figure>

### Open Agents, Harnesses, and Spaces Apps

Among open-source agent harnesses, **OpenClaw**, **Hermes**, and **opencode** lead GitHub stars. On OpenRouter, open harnesses pair heavily with open models: **DeepSeek** and **GLM**'s latest releases account for comparable traffic and together represent **one-fifth of requests**, while open models overall account for **one-third of all requests routed through harnesses**.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-14.avif" alt="GitHub star rankings for top open-source agent harnesses including OpenClaw, Hermes, and opencode" width="1139" height="500" loading="lazy" />
  <figcaption>Figure 14 — Most-starred open agent harnesses on GitHub: OpenClaw, Hermes, and opencode lead developer adoption.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-15.avif" alt="OpenRouter harness traffic share showing DeepSeek and GLM reaching one-fifth of requests and open models accounting for one-third overall" width="1400" height="294" loading="lazy" />
  <figcaption>Figure 15 — Harness traffic on OpenRouter: open models represent one-third of all requests, led by DeepSeek and GLM.</figcaption>
</figure>

On the Hub's application layer, **agents, tools, and Model Context Protocol (MCP) infrastructure** surged to roughly **20% of classifiable new Spaces** between January and September 2026 (up from **3%** in 2024). Data, document, and search apps represented **16%**, while developer tools, training, and evaluations accounted for **15%**. Meanwhile, creative apps (image generation, video generation, and image editing—such as [LongCat-Video-Avatar](https://huggingface.co/spaces/victor/LongCat-Video-Avatar-1.5) and [Supertonic text-to-speech](https://huggingface.co/spaces/Supertone/supertonic-3)) comprised **16% of categorized model-linked Spaces** yet captured **45% of visits** over the past year. Notably, **~44% of Spaces** showcase models under **1 billion parameters**.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-16.avif" alt="Quarterly Hugging Face Spaces creation and category breakdown showing agents, tools, and MCP rising to ~20% of new classifiable Spaces in 2026" width="556" height="430" loading="lazy" />
  <figcaption>Figure 16 — Spaces by category through 2026: agents, tools, and MCP infrastructure jump from 3% (2024) to ~20% of new Spaces.</figcaption>
</figure>

---

## 4. Coding Agents as First-Class Hub Users & the License Landscape

Coding agents are no longer just tools built *with* Hub models—they are actively **publishing to the Hub**. Analysis of Hub activity shows that agent-tagged clients accounted for roughly **one in seven new repositories** in September 2026 (across models, datasets, Spaces, and storage buckets). Agent-created Spaces more than doubled from **~3,000 in April to 6,500 in September**. By repository type, agents represent **~15.5%** of Kernel repository users and **~4%** for models and datasets, powered by workflows like the [Hugging Face MCP server](https://huggingface.co/docs/hub/agents-mcp) and [Skills](https://huggingface.co/docs/hub/agents-skills).

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-17.avif" alt="Growth in repositories created by agent-tagged clients on Hugging Face, with Spaces doubling from ~3,000 in April to 6,500 in September 2026" width="580" height="491" loading="lazy" />
  <figcaption>Figure 17 — Agent-tagged client activity: 1 in 7 new repositories in September came from coding agents, with Spaces more than doubling since April.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-18.avif" alt="Share of agent-tagged users by repository type showing ~15.5% for Kernel repositories and ~4% for models and datasets" width="778" height="368" loading="lazy" />
  <figcaption>Figure 18 — Agent share by repository type: ~15.5% of Kernel repository users and ~4% of model/dataset contributors.</figcaption>
</figure>

On licensing, the ecosystem has bifurcated by scale: smaller models (especially **20B–40B parameters**) predominantly use standard permissive licenses like **MIT** and **Apache 2.0**, whereas frontier models **above 1T parameters**—including Kimi-K3, Mistral Large 4, and [GLM-5.3](https://huggingface.co/zai-org/GLM-5.3)—increasingly adopt custom licenses with **model-as-a-service (MaaS)** carve-outs.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-19.avif" alt="License distribution across model parameter sizes showing permissive MIT/Apache 2.0 for 20B-40B models and custom MaaS carve-outs above 1T" width="1400" height="746" loading="lazy" />
  <figcaption>Figure 19 — License landscape by parameter count: permissive standards dominate 20B–40B releases while 1T+ models favor MaaS carve-outs.</figcaption>
</figure>

---

## 5. The Western (Open) Frontier

A fall wave of Western releases from **Thinking Machines, Mistral, Meta, NVIDIA, and Reflection** significantly boosted launch velocity. Thinking Machines' `Inkling-2-Mini` posted the fastest Western debut on the Hub—**6,921 likes in 13 days**, crossing 1,000 likes in just four days and becoming the 17th most-liked model overall.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-20.avif" alt="Launch velocity of Western open frontier models highlighting Thinking Machines Inkling-2-Mini reaching 6,921 likes in 13 days" width="1400" height="715" loading="lazy" />
  <figcaption>Figure 20 — Western open frontier launch velocity: Thinking Machines' Inkling-2-Mini sets the fastest Western debut on the Hub.</figcaption>
</figure>

In all-time downloads, **NVIDIA's Nemotron 3.5 Lightning** leads Western fall contenders at **2.44M**, followed by **Meta's Apache-licensed Muse-Glimmer-30B** at **1.25M**, while both newly shipped Inkling-2 models show steep early trajectories.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-21.avif" alt="All-time download comparison of Western open frontier releases led by NVIDIA Nemotron 3.5 Lightning (2.44M) and Meta Muse-Glimmer-30B (1.25M)" width="1400" height="875" loading="lazy" />
  <figcaption>Figure 21 — Western open frontier downloads: NVIDIA Nemotron 3.5 Lightning (2.44M) and Meta Muse-Glimmer-30B (1.25M) lead cumulative volume.</figcaption>
</figure>

---

## 6. Sovereignty & Full Openness

Digital sovereignty and open-source AI have become tightly intertwined, tracked in the Hugging Face policy team's [popular sovereign models collection](https://huggingface.co/collections/hfpolicy/sovereign-ai-projects). Defining sovereign repositories as artifacts backed by explicit national or regional government support, the report highlights sustained momentum across regions:

- **South Korea:** [South Korea's AI national champion competition](https://www.msit.go.kr/eng/bbs/view.do?sCode=eng&mId=4&mPid=2&bbsSeqNo=42&nttSeqNo=1212) (with LG AI, Upstage, and SKT) has surpassed **30 million total downloads** across its sovereign models, driving domestic deployment in [banking](https://www.koreatimes.co.kr/business/banking-finance/20260121/bok-teams-up-with-naver-to-launch-sovereign-ai-service).
- **France & the EU:** Mistral remains a leader in total open model downloads and powers European deployments across [manufacturing](https://cybermagazine.com/news/how-mistral-ai-drives-sovereign-ai-adoption-in-manufacturing) and [legal systems](https://beta.gouv.fr/startups/investigation-cour-d-appel-de-paris.html). In summer 2026, the EU also [selected the EUROPA consortium](https://digital-strategy.ec.europa.eu/en/news/commission-selects-europa-consortium-winner-frontier-ai-grand-challenge-project-build-european-open) to build a frontier open model tailored for EU languages.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-22.avif" alt="Monthly downloads and sustained popularity of sovereign AI model projects across France, South Korea, and Switzerland" width="1331" height="694" loading="lazy" />
  <figcaption>Figure 22 — Sovereign AI momentum: sustained monthly downloads across flagship national and regional model initiatives.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-23.avif" alt="Regional adoption and cumulative download comparison for sovereign AI initiatives including Mistral and South Korean national champions" width="1400" height="790" loading="lazy" />
  <figcaption>Figure 23 — Sovereign model reach: Mistral and Korean national champion models (>30M downloads) anchor global sovereign adoption.</figcaption>
</figure>

Examining how developers build on sovereign models, fine-tunes and LoRA adaptors are the most common derivatives. [Mistral 7B-Instruct-v0.3](https://huggingface.co/mistralai/Mistral-7B-Instruct-v0.3) leads as a base model by a wide margin, followed by Korean (LGAI, Upstage) and Swiss (Swiss-AI) releases, with builders favoring smaller, efficient checkpoints for customization and quantization. Individual builders outnumber organizations by a wide margin—especially for Spaces—while organizations distribute their activity more evenly.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-24.avif" alt="Derivative breakdown for sovereign models showing fine-tunes and LoRA adaptors led by Mistral 7B-Instruct-v0.3, Korean, and Swiss base models" width="1296" height="767" loading="lazy" />
  <figcaption>Figure 24 — Sovereign model derivatives: fine-tunes and LoRA adaptors dominate, led by Mistral 7B-Instruct-v0.3.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-25.avif" alt="Comparison of individual builders versus organizations building on sovereign models across Spaces, models, and datasets" width="1400" height="758" loading="lazy" />
  <figcaption>Figure 25 — Who builds on sovereign models: individual developers outnumber organizations and heavily favor Spaces.</figcaption>
</figure>

### Full Openness: Switzerland's Apertus 1.5

Switzerland's **Apertus** initiative exemplifies full-stack openness under Apache 2.0—releasing training datasets, checkpoints, evaluations, evaluation code, and deployment recipes. Its [Apertus 1.5 8B and 70B models](https://huggingface.co/collections/swiss-ai/apertus-v15) (July 2026) were followed in October 2026 by detailed [release notes](https://huggingface.co/blog/swiss-ai/apertus-v15-release-notes), a [technical report](https://arxiv.org/abs/2610.15542), and public [evaluation reporting](https://evalcards.evalevalai.com/models/swiss-ai/Apertus-v1.5-70B).

---

## 7. Cyber Defense & Training Hardware

### Defensive Cyber Assets

Following the July 2026 Hugging Face sandbox-breakout incident and attacks such as [Fireworks' response using mixed closed and open models](https://x.com/lqiao/article/2119943330612256890), defensive open-weight tooling has accelerated. Recent [evaluations](https://semgrep.dev/blog/2026/we-have-mythos-at-home-glm-52-beats-claude-in-our-cyber-benchmarks/#:~:text=But%20we%20also%20just%20ran%20Claude%20Code,They%20saw%20a%20prompt%20and%20a%20codebase.) show open models deliver strong cyber-defense capability at a fraction of proprietary costs: as of late October 2026, three open models sit in **AAII's Cyber Index "most attractive" quadrant**, and [Kimi K3.1 Pro](https://huggingface.co/moonshotai/Kimi-K3.1-Pro), [DeepSeek V4.1 Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017) 1017 (max), and `Mimo-V2.6-Pro` rank near the top of the composite cyber leaderboard.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-26.avif" alt="AAII Cyber Index quadrant chart showing three open models in the most attractive cost-performance quadrant as of late October 2026" width="1400" height="645" loading="lazy" />
  <figcaption>Figure 26 — Cyber defense cost-performance: three open-weight models sit in AAII's Cyber Index "most attractive" quadrant.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-27.avif" alt="Composite cyber leaderboard comparing Kimi K3.1 Pro, DeepSeek V4.1 Flash 1017, and Mimo-V2.6-Pro against proprietary baselines" width="1400" height="518" loading="lazy" />
  <figcaption>Figure 27 — Composite cyber leaderboard: open frontier models rank near the top for defensive security tasks.</figcaption>
</figure>

Smaller fine-tuned classifiers, prompt-injection guards, Reflection AI's [Iris-Cyber-Probe](https://huggingface.co/reflection/Iris-Cyber-Probe), Microsoft's [multi-model defensive architectures](https://www.microsoft.com/en-us/security/blog/2026/05/12/defense-at-ai-speed-microsofts-new-multi-model-agentic-security-system-tops-leading-industry-benchmark/), security [harnesses](https://semgrep.dev/blog/2026/comparing-open-source-ai-code-security-harnesses/), and NVIDIA's [OpenShell](https://build.nvidia.com/openshell) are curated in the Hub's [cyber-tools collection](https://huggingface.co/collections/hfpolicy/cyber-tools), which saw a visible surge in downloads following the OpenAI-HF cyber incident.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-28.avif" alt="Download surge across cyber-defense models and tools on Hugging Face following the July 2026 cyber incident" width="1400" height="699" loading="lazy" />
  <figcaption>Figure 28 — Post-incident cyber surge: community engagement with defensive models and tools spikes after July 2026.</figcaption>
</figure>

### Training Hardware Transparency

Tracking by Hugging Face and CEPS since their June 2026 [hardware analysis](https://huggingface.co/spaces/hfpolicy/ai-hardware-analysis#inference-hardware-disclosure-is-as-important-as-training-hardware) shows the hardware landscape has barely budged despite ~1,400 new models entering the rankings: **roughly half of top models on the Hub still do not disclose training hardware**, while **NVIDIA accounts for 41.6%** of all top models (up slightly from 40.8%).

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-29.avif" alt="Training hardware disclosure rate among top Hugging Face models showing roughly half still do not report training hardware" width="1400" height="560" loading="lazy" />
  <figcaption>Figure 29 — Training hardware transparency: roughly 50% of top Hub models still omit training hardware disclosures.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-30.avif" alt="Training hardware share breakdown showing NVIDIA at 41.6% of all top models, up from 40.8% in June 2026" width="1400" height="800" loading="lazy" />
  <figcaption>Figure 30 — Hardware concentration: NVIDIA accounts for 41.6% of top Hub models even as ~1,400 new models enter the rankings.</figcaption>
</figure>

---

## 8. AI Evaluations, Science, and the Robotics Boom

### Open Evaluations & Verifiable Traces

Hugging Face has become the central clearinghouse for open evaluations. [Community Evals](https://huggingface.co/blog/community-evals) grew from four benchmarks at its February 2026 launch to **more than 1,200 leaderboard entries** by early November, alongside **[63 official benchmarks](https://huggingface.co/spaces/huggingface/hub-stats/blob/6b917bf524a1474b4a32a6c07ef5128b965735bf/stats.json)** and **[more than 850 public agent-trace datasets](https://huggingface.co/datasets?other=agent-traces)** enabled by the [trace viewer](https://huggingface.co/changelog/agent-trace-viewer).

In October 2026 alone, **[1,809 accounts published 2,801 evaluation datasets](https://huggingface.co/spaces/huggingface/hub-stats/blob/6b917bf524a1474b4a32a6c07ef5128b965735bf/stats.json)**—up from 117 accounts and 195 datasets in October 2025—while the Hub hosted **[3,585 leaderboard and arena Spaces](https://huggingface.co/spaces/huggingface/hub-stats)** by November 20 (including the [Open TTS Leaderboard](https://huggingface.co/spaces/hf-audio/open_tts_leaderboard), [Harness Leaderboard](https://huggingface.co/spaces/joelniklaus/harness-leaderboard), AI4Bharat's [MILU](https://huggingface.co/datasets/ai4bharat/MILU), Vals AI's [Finance Agent Benchmark](https://huggingface.co/datasets/vals-ai/finance_agent_benchmark), and Mercor's [APEX-Agents](https://huggingface.co/datasets/mercor/apex-agents)). As [evaluation costs rise](https://evalevalai.com/research/2026/04/29/eval-costs-bottleneck/) (e.g., ~USD 40,000 for 21,730 runs in the [Holistic Agent Leaderboard](https://arxiv.org/abs/2510.11977), or ~USD 4,746 across 28,849 trials in an [independent Harness Leaderboard audit](https://www.honesty.tools/blog/niklaus-harness-leaderboard-reading-note/)), publishing full traces lets researchers verify scores without re-running expensive experiments.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-31.avif" alt="Growth of AI evaluations on Hugging Face showing 2,801 eval datasets published by 1,809 accounts in October 2026, 3,585 leaderboard Spaces, and 850+ agent-trace datasets" width="1400" height="738" loading="lazy" />
  <figcaption>Figure 31 — Open evaluations at scale: 2,801 evaluation datasets published in October 2026 alone alongside 3,585 leaderboard Spaces.</figcaption>
</figure>

### Science as a Growing Frontier

Between January 1 and November 20, 2026, researchers published **18,400 scientific datasets** (more than 4x the 4,200 published in the same 2025 window, excluding single-account bulk uploads) and **14,800 scientific models** (up from ~6,200). Across **14 scientific fields**, the Hub now holds **33,101 public models**, **31,277 datasets**, and **2,699 Spaces**, bolstered by 284 challenge-linked repositories (up from 72 in all of 2025) such as the [Vesuvius Challenge](https://huggingface.co/scrollprize), [OpenADMET](https://openadmet-openadmet-expansionrx-challenge.hf.space/), and Hugging Face's [Project ProtoStar](https://huggingface.co/blog/announcing-project-protostar).

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-32.avif" alt="Scientific AI growth on Hugging Face showing 18,400 datasets and 14,800 models published in 2026 across 14 scientific fields" width="1179" height="686" loading="lazy" />
  <figcaption>Figure 32 — Scientific AI on the Hub: 18,400 scientific datasets and 14,800 models published through November 20, 2026.</figcaption>
</figure>

Every single one of the 14 disciplines grew in Q3 2026 compared to Q3 2025: **medicine and health** rose from **336 to 1,086** quarterly datasets, **mathematics** from **191 to 904**, **Earth observation** more than sevenfold from **98 to 693**, and **astronomy** from **15 to 325**.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-33.avif" alt="Q3 2025 vs Q3 2026 scientific dataset growth across all 14 disciplines led by medicine (336 to 1,086), math (191 to 904), Earth observation (98 to 693), and astronomy (15 to 325)" width="1166" height="639" loading="lazy" />
  <figcaption>Figure 33 — Growth across all 14 scientific disciplines: medicine, mathematics, Earth observation, and astronomy lead quarterly expansion.</figcaption>
</figure>

### Robotics Boom and New Contributors

Robotics momentum peaked in November 2026, overwhelmingly tagged with the **LeRobot** framework and catalyzed by the August launch and October NVIDIA GTC showcase of [Microduck](https://pollen-robotics.com/microduck/). Over the past 30 days, the two most-downloaded robotics datasets—AgiBot World's `AgiBotWorld2026` and Peking University's `Open-HumanWAM-50K`—each surpassed **900,000 downloads**, with AgiBot, Galaxea, Sharpa, Robbyant (Ant Group), and Unitree publishing both datasets and policies in the open.

<figure class="mfig">
  <img src="/images/hf-state-of-os-fall-2026/fig-34.avif" alt="Robotics boom on Hugging Face showing LeRobot framework tags peaking in November 2026 alongside 900k+ monthly downloads for top robotics datasets" width="1400" height="694" loading="lazy" />
  <figcaption>Figure 34 — Robotics boom: LeRobot-tagged repositories peak in November 2026 as open datasets and policies surge.</figcaption>
</figure>

---

## 9. Looking Forward

Closing out Fall 2026, Hugging Face highlights three forces shaping the next phase of open-source AI:

1. **Affordability-driven enterprise adoption:** Delivering near-frontier capability at roughly one-tenth the token cost is pushing more organizations toward open weights for everything from cyber defense to routine business operations.
2. **Technological sovereignty as strategic insurance:** From South Korea to the UK and the EU, countries seeking reliable, locally governable AI infrastructure are treating open ecosystems as essential.
3. **Open evaluations and reproducible science:** Shared benchmarks, public agent traces, and domain datasets are uniting thousands of researchers around verifiable, collaborative AI progress.

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED PRIMARY SOURCES</span> <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-fall-2026" target="_blank" rel="noopener noreferrer">State of Open Source on Hugging Face: Fall 2026</a> · <a href="https://huggingface.co/blog/state-of-open-models-summer-2026" target="_blank" rel="noopener noreferrer">State of Open Models: Summer 2026</a> · <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026" target="_blank" rel="noopener noreferrer">State of Open Source on Hugging Face: Spring 2026</a> · <a href="https://huggingface.co/spaces/huggingface/hub-stats" target="_blank" rel="noopener noreferrer">Hugging Face Hub Stats</a> · <a href="https://huggingface.co/collections/hfpolicy/sovereign-ai-projects" target="_blank" rel="noopener noreferrer">Sovereign AI Projects Collection</a> · <a href="https://huggingface.co/collections/hfpolicy/cyber-tools" target="_blank" rel="noopener noreferrer">Cyber Tools Collection</a></p>
