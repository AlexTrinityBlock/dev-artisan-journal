import type { Lang } from '../i18n/config';

/**
 * CV / profile page content, one payload per locale.
 * Certification and product names stay in their official form; the prose
 * around them is translated.
 */

export interface SectionHead {
  tag: string;
  title: string;
  desc?: string;
}

export interface PortfolioPreview {
  src: string;
  alt: string;
  label: string;
}

export interface PortfolioItem {
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  stack: string;
  articlePath: string;
  articleLabel: string;
  secondaryArticlePath?: string;
  secondaryArticleTag?: string;
  secondaryArticleLabel?: string;
  githubUrl: string;
  githubLabel: string;
  previews: PortfolioPreview[];
}

export interface Certification {
  tag: string;
  title: string;
  issuer: string;
  id: string;
  url: string;
  image: string;
  description: string;
  meta: string;
}

export interface TrainingItem {
  tag: string;
  title: string;
  issuer: string;
  date: string;
  image: string;
  description: string;
  url: string;
  urlLabel: string;
  external?: boolean;
  meta: string;
}

export interface SkillGroup {
  tag: string;
  title: string;
  skills: { name: string; level: string }[];
  synopsis: string;
  stack: string;
}

export interface TimelineEntry {
  tag: string;
  period: string;
  company: string;
  location: string;
  role: string;
  bullets: string[];
  stack?: string;
}

export interface CVData {
  seo: { title: string; description: string };
  hero: {
    tag: string;
    role: string;
    status: string;
    name: string;
    alias: string;
    intro: string;
    ledger: { k: string; v: string }[];
  };
  sections: {
    portfolio: SectionHead;
    certs: SectionHead;
    training: SectionHead;
    skills: SectionHead;
    timeline: SectionHead;
    dispatch: SectionHead;
  };
  portfolio: PortfolioItem[];
  certs: Certification[];
  training: TrainingItem[];
  skillGroups: SkillGroup[];
  timeline: TimelineEntry[];
  dispatch: {
    tag: string;
    telemetry: string;
    locationTitle: string;
    locationText: string;
    term: { k: string; v: string }[];
    mail: string;
    copyEmail: string;
    copyPhone: string;
    src: string;
    mapTooltip: string;
    mapSub: string;
    mapLabel: string;
  };
}

const en: CVData = {
  seo: {
    title: 'Alex.Hsiao (Wei-Chun Hsiao · 蕭維均) — Full-Stack GenAI Engineer',
    description:
      'Curriculum Vitae and verified credentials of Alex.Hsiao (Wei-Chun Hsiao · 蕭維均) — Full-Stack GenAI Engineer. 5 verified professional certifications, an ISO/IEC 27001 Lead Auditor training course passed (IRCA registration pending), an IEEE publication, and ~4.5 years of software engineering experience.',
  },
  hero: {
    tag: 'SYSTEM // 01 · CANDIDATE PROFILE',
    role: 'FULL-STACK GENAI ENGINEER',
    status: 'ACTIVE // TAIPEI NODE',
    name: 'Alex Hsiao',
    alias: '(Wei-Chun Hsiao · 蕭維均)',
    intro:
      'Currently serving as a <strong>Full-Stack GenAI Engineer</strong> at Tatung System Technologies, with hands-on expertise spanning full-stack application development, LLM agents and RAG pipelines, containerized GPU infrastructure (NVIDIA GPU Operator & HAMi), stateful Multi-Agent LLMs with LangGraph, distributed microservices, and ISO/IEC 27001 security compliance.',
    ledger: [
      { k: 'TARGET ROLES', v: 'FullStack Engineer / GenAI Systems Architect' },
      { k: 'EXPERIENCE', v: '~3 Years Enterprise FullStack & ML' },
      { k: 'TOTAL EXPERIENCE', v: '~4.5 Years incl. Master’s Research' },
      { k: 'EDUCATION', v: 'M.S. in CSIE, National Chiayi University' },
    ],
  },
  sections: {
    portfolio: {
      tag: 'SYSTEM // 02 · SELECTED PORTFOLIO',
      title: 'Selected Portfolio',
      desc: 'Self-hosted systems and open-source engineering artifacts.',
    },
    certs: {
      tag: '// 01 · VERIFIED CREDENTIALS',
      title: 'Five Verified Certifications, Training Course Passed & IEEE Peer-Reviewed Publication',
    },
    training: {
      tag: '// 02 · COMPLETED TRAINING & COURSES',
      title: 'Completed Training & Specialized Courses',
      desc: 'Self-paced labs and hands-on courses covering Physical AI world models, LLM fine-tuning, AI agents, and MCP.',
    },
    skills: {
      tag: '// 03 · PRODUCTION TECHNICAL TAXONOMY',
      title: 'End-to-End Technology Stack & Infrastructure Tools',
    },
    timeline: {
      tag: '// 04 · CAREER CHRONICLE',
      title: 'Professional Experience & Research Trajectory',
    },
    dispatch: {
      tag: '// 05 · DISPATCH & CONTACT',
      title: 'Direct Communication Channel & Availability',
    },
  },
  portfolio: [
    {
      tag: 'PROJECT // 01 · OPEN SOURCE',
      title: 'Apsor Archive',
      subtitle: 'A private archive for your family’s memories, kept by librarians who remember.',
      description:
        'Self-hosted Docker Compose memory library built with FastAPI, React, PostgreSQL Row-Level Security, pgvector, RustFS, and local-first embeddings (blink-multilingual-64M). Six AI librarians search your files and cite exact passages.',
      stack: 'FastAPI · React · PostgreSQL RLS · pgvector · Valkey · RabbitMQ · RustFS · Docker Compose',
      articlePath: '/blog/2026/12-apsor-archive/',
      articleLabel: 'READ SYSTEM DEEP-DIVE',
      githubUrl: 'https://github.com/AlexTrinityBlock/apsor-archive',
      githubLabel: 'VIEW ON GITHUB',
      previews: [
        {
          src: '/images/apsor-archive/fig01-dinner.avif',
          alt: 'The Dinner of Recipes: six AI librarians at the oak table',
          label: 'FIG 01 // THE DINNER OF RECIPES',
        },
        {
          src: '/images/apsor-archive/fig02-chat.avif',
          alt: 'Apsor Archive main chat interface with Vellum citing passages',
          label: 'FIG 02 // ARCHIVE STUDIO CHAT',
        },
      ],
    },
    {
      tag: 'PROJECT // 02 · OPEN SOURCE',
      title: 'know-your-artifact',
      subtitle: 'Strictly requires the LLM to ensure you understand what you are creating before allowing work to proceed.',
      description:
        'Proceeding without understanding is irresponsible and can cause accidents and wasted resources. This open-source Agent Skill & Claude Code Plugin (@alextrinityblock/know-your-artifact v0.1.0, MIT) requires the LLM to teach whatever you do not understand in your own language—preventing long-term atrophy and complacency. Built with progressive disclosure across Coding (7), Art & Visual (2), Writing (3), and Human Explanation (1) guides; installable via npx skills add or /plugin marketplace add + /plugin install.',
      stack: 'Agent Skills · Claude Code Plugin · Markdown · GitHub Actions · MIT',
      articlePath: '/blog/2026/12-build-installable-agent-skill/',
      articleLabel: 'READ SYSTEM DEEP-DIVE',
      secondaryArticlePath: '/blog/2026/12-know-your-artifact-philosophy/',
      secondaryArticleTag: 'PHILOSOPHY //',
      secondaryArticleLabel: 'READ DESIGN PHILOSOPHY',
      githubUrl: 'https://github.com/AlexTrinityBlock/know-your-artifact',
      githubLabel: 'VIEW ON GITHUB',
      previews: [
        {
          src: '/images/know-your-artifact/banner.avif',
          alt: 'know-your-artifact official banner for the Agent Skill and Claude Code Plugin',
          label: 'FIG 01 // KNOW-YOUR-ARTIFACT BANNER',
        },
        {
          src: '/images/know-your-artifact/fig02-progressive-disclosure-tree.svg',
          alt: 'Progressive disclosure directory tree diagram for know-your-artifact Agent Skill',
          label: 'FIG 02 // PROGRESSIVE DISCLOSURE TREE',
        },
      ],
    },
  ],
  certs: [
    {
      tag: 'CREDENTIAL // 01 · GENAI',
      title: 'NVIDIA Certified Professional: Generative AI LLMs',
      issuer: 'NVIDIA // CREDLY VERIFIED',
      id: 'f2df353f-b36d-41d5-b652-fbcea74abc6c',
      url: 'https://www.credly.com/badges/f2df353f-b36d-41d5-b652-fbcea74abc6c/public_url',
      image: '/images/certifications/nvidia-genai-llms-full.avif',
      description:
        'Validates enterprise mastery in building, deploying, and accelerating large language model architectures. Encompasses parameter-efficient fine-tuning (PEFT/LoRA), vLLM & Triton inference serving, retrieval-augmented generation (RAG), and production LLM evaluation.',
      meta: 'NVIDIA Deep Learning Institute · Verified',
    },
    {
      tag: 'CREDENTIAL // 02 · CLOUD NATIVE',
      title: 'Certified Kubernetes Administrator (CKA)',
      issuer: 'LINUX FOUNDATION / CNCF',
      id: 'fcbae132-9ad2-4995-ae14-6feeaa914d28',
      url: 'https://www.credly.com/badges/fcbae132-9ad2-4995-ae14-6feeaa914d28/public_url',
      image: '/images/certifications/cka-full.avif',
      description:
        'Demonstrates production competence in Kubernetes cluster architecture, core component troubleshooting, networking (CNI/Ingress), storage volumes (CSI), cluster security, RBAC policies, and container workload maintenance.',
      meta: 'Cloud Native Computing Foundation · Verified',
    },
    {
      tag: 'CREDENTIAL // 03 · CLOUD ARCHITECTURE',
      title: 'AWS Certified Solutions Architect – Professional (SAP)',
      issuer: 'AMAZON WEB SERVICES',
      id: '13a54046-b8d0-40df-9094-8222ec7b0d2e',
      url: 'https://www.credly.com/badges/13a54046-b8d0-40df-9094-8222ec7b0d2e',
      image: '/images/certifications/aws-sap-full.avif',
      description:
        'Pinnacle AWS professional credential validating advanced expertise in complex multi-tier enterprise architecture, multi-account governance (AWS Control Tower), high availability, disaster recovery, cost optimization, and hybrid cloud migrations.',
      meta: 'Amazon Web Services · SAP-C02 Professional',
    },
    {
      tag: 'CREDENTIAL // 04 · CLOUD ARCHITECTURE',
      title: 'Google Cloud Professional Cloud Architect (PCA)',
      issuer: 'GOOGLE CLOUD',
      id: 'd0031cb8-c858-4a63-8f54-521020f54a44',
      url: 'https://www.credly.com/badges/d0031cb8-c858-4a63-8f54-521020f54a44',
      image: '/images/certifications/gcp-pca-full.avif',
      description:
        'Certifies comprehensive architecture competence on Google Cloud Platform, encompassing scalable microservice topologies on GKE, VPC network security, IAM least-privilege governance, data migration pipelines, and enterprise reliability engineering.',
      meta: 'Google Cloud Certified · Professional Tier',
    },
    {
      tag: 'CREDENTIAL // 05 · SECURITY GOVERNANCE',
      title: 'ISO/IEC 27001 Lead Auditor Training Course – Passed (Information Security)',
      issuer: 'TKSG // ISMS GOVERNANCE',
      id: '5615205852WH',
      url: 'https://tksg.org/admin/tool/certificate/index.php?code=5615205852WH',
      image: '/images/certifications/iso27001-full.avif',
      description:
        'Lead Auditor training course examination passed, validating deep knowledge in Information Security Management Systems (ISMS), risk assessment methodologies, Annex A security control implementation, compliance audits, and security baseline governance.',
      meta: 'TKSG ISMS · Course Passed, IRCA Registration Pending',
    },
    {
      tag: 'CREDENTIAL // 06 · PYTHON ENGINEERING',
      title: 'PCPP1™ – Certified Professional Python Programmer Level 1',
      issuer: 'OPENEDG PYTHON INSTITUTE // CREDLY VERIFIED',
      id: '07249b48-0f1a-4b15-bf4a-f875a4fbec6b',
      url: 'https://www.credly.com/badges/07249b48-0f1a-4b15-bf4a-f875a4fbec6b',
      image: '/images/certifications/python-pcpp-1.avif',
      description:
        'Flagship professional-level Python certification from the OpenEDG Python Institute validating advanced object-oriented programming, coding conventions and design standards, GUI application development with standard toolkits, network programming fundamentals (sockets, HTTP methods, and REST clients), and core Python standard library mastery. An industry-recognized credential that signals production-ready Python engineering capability.',
      meta: 'OpenEDG Python Institute · PCPP-32-101 Professional',
    },
    {
      tag: 'PUBLICATION // 07 · IEEE PEER-REVIEWED',
      title: 'IEEE Xplore: Deep Learning SQLi & XSS Detection',
      issuer: 'IEEE XPLORE // PEER REVIEWED',
      id: '10210155',
      url: 'https://ieeexplore.ieee.org/abstract/document/10210155',
      image: '/images/paper/paper.avif',
      description:
        'Peer-reviewed research publication in IEEE Xplore introducing a novel hybrid deep learning architecture combining Multi-Model CNN, Bidirectional GRU, and Multi-Head Self-Attention mechanisms for robust real-time detection of SQLi and XSS attacks.',
      meta: 'IEEE Xplore Doc: 10210155 · Master Thesis',
    },
  ],
  training: [
    {
      tag: 'TRAINING // 01 · PHYSICAL AI',
      title: 'From Perception to Prediction: Developing Physical AI with Cosmos 3',
      issuer: 'NVIDIA DEEP LEARNING INSTITUTE',
      date: '2026-12',
      image: '/images/nvidia-cosmos3-course/17-course-completed.avif',
      description:
        'Self-paced DLI cloud lab on 2× NVIDIA H100 NVL GPUs covering the Cosmos 3 omni-model architecture (Edge/Nano/Super), Reasoner prompting, world augmentation pipelines, step distillation, and unified action representation.',
      url: '/blog/2026/12-nvidia-cosmos3-course-experience/',
      urlLabel: 'Read Course Notes',
      external: false,
      meta: 'NVIDIA DLI · 100% Completed (02:00)',
    },
    {
      tag: 'TRAINING // 02 · LLM COURSE',
      title: 'The LLM Course – Unit 3: Fine-tuning Language Models',
      issuer: 'HUGGING FACE',
      date: '2026-04-12',
      image: '/images/training/hf-llm-unit3.avif',
      description:
        'Certificate of Achievement for completing Unit 3 covering dataset preprocessing, Trainer API workflows, and fine-tuning pre-trained language models with Transformers.',
      url: 'https://huggingface.co/learn/llm-course',
      urlLabel: 'Course Page',
      external: true,
      meta: 'Hugging Face · Certificate of Achievement',
    },
    {
      tag: 'TRAINING // 03 · LLM COURSE',
      title: 'The LLM Course – Unit 1: Fundamentals of LLMs',
      issuer: 'HUGGING FACE',
      date: '2026-04-11',
      image: '/images/training/hf-llm-unit1.avif',
      description:
        'Certificate of Achievement for completing Unit 1 covering Transformer architectures, tokenization, attention mechanisms, and inference pipelines.',
      url: 'https://huggingface.co/learn/llm-course',
      urlLabel: 'Course Page',
      external: true,
      meta: 'Hugging Face · Certificate of Achievement',
    },
    {
      tag: 'TRAINING // 04 · AI AGENTS',
      title: 'Hugging Face Agents Course – Certificate of Excellence',
      issuer: 'HUGGING FACE',
      date: '2026-04-04',
      image: '/images/training/hf-agents-excellence.avif',
      description:
        'Full course completion award demonstrating hands-on design, tool calling, orchestration, and evaluation of autonomous AI agents.',
      url: 'https://huggingface.co/learn/agents-course',
      urlLabel: 'Course Page',
      external: true,
      meta: 'Hugging Face · Certificate of Excellence',
    },
    {
      tag: 'TRAINING // 05 · AI AGENTS',
      title: 'Hugging Face Agents Course – Unit 1: Fundamentals of Agents',
      issuer: 'HUGGING FACE',
      date: '2026-03-29',
      image: '/images/training/hf-agents-unit1.avif',
      description:
        'Certificate of Achievement for completing Unit 1 on agent loops, Thought-Action-Observation patterns, system prompting, and tool integration.',
      url: 'https://huggingface.co/learn/agents-course',
      urlLabel: 'Course Page',
      external: true,
      meta: 'Hugging Face · Certificate of Achievement',
    },
    {
      tag: 'TRAINING // 06 · MCP',
      title: 'The MCP Course – Unit 3: MCP for Production Automation',
      issuer: 'HUGGING FACE',
      date: '2026-03-28',
      image: '/images/training/hf-mcp-unit3.avif',
      description:
        'Certificate of Achievement for completing Unit 3 focused on applying the Model Context Protocol to automated production workflows and tool integrations.',
      url: 'https://huggingface.co/learn/mcp-course',
      urlLabel: 'Course Page',
      external: true,
      meta: 'Hugging Face · Certificate of Achievement',
    },
    {
      tag: 'TRAINING // 07 · MCP',
      title: 'The MCP Course – Unit 1: Fundamentals of MCP',
      issuer: 'HUGGING FACE',
      date: '2026-03-15',
      image: '/images/training/hf-mcp-unit1.avif',
      description:
        'Certificate of Achievement for completing Unit 1 covering Model Context Protocol architecture, servers, clients, tools, resources, and prompts.',
      url: 'https://huggingface.co/learn/mcp-course',
      urlLabel: 'Course Page',
      external: true,
      meta: 'Hugging Face · Certificate of Achievement',
    },
  ],
  skillGroups: [
    {
      tag: 'SYSTEM // ML & INFERENCE',
      title: 'GenAI & Machine Learning',
      skills: [
        { name: 'vLLM Inference Engine', level: 'Enterprise' },
        { name: 'LangGraph Multi-Agents', level: 'Production' },
        { name: 'RAG & Hybrid Retrieval', level: 'Production' },
        { name: 'LLM Agent Evaluation', level: 'Production' },
        { name: 'HAMi vGPU Slicing', level: 'Enterprise' },
        { name: 'NVIDIA GPU Operator', level: 'Production' },
        { name: 'PyTorch & TensorFlow', level: '~3 Years' },
      ],
      synopsis:
        'Architecting on-premises containerized GPU infrastructure with NVIDIA GPU Operator and HAMi vGPU slicing to maximize compute density and hardware utilization. Designing stateful multi-agent orchestration with LangGraph, retrieval-augmented generation (RAG) over hybrid vector + BM25 retrieval with PGroonga, low-latency streaming inference via vLLM, and automated Agent evaluation across 300-question test suites.',
      stack: 'Kubernetes GPU Operator · HAMi · LangGraph · RAG (PGroonga) · vLLM · Valkey · PyTorch · HuggingFace',
    },
    {
      tag: 'SYSTEM // BACKEND & AMQP',
      title: 'FullStack & Distributed Systems',
      skills: [
        { name: 'Spring Boot / Java', level: 'Production' },
        { name: 'FastAPI / Python', level: '~3 Years' },
        { name: 'Node.js (Async Runtimes)', level: '~3 Years' },
        { name: 'RabbitMQ (AMQP Broker)', level: 'Production' },
        { name: 'Django / Flask', level: '~2 Years' },
        { name: 'PHP / Laravel', level: '~1 Year' },
      ],
      synopsis:
        'Engineering high-throughput, non-blocking asynchronous microservices and reactive interfaces using Spring Boot, FastAPI, modern Node.js, and React. Implementing enterprise AMQP message broker topologies with RabbitMQ to decouple critical distributed workloads and ensure reliable, fault-tolerant asynchronous task execution.',
      stack: 'Spring Boot · Java · FastAPI · Python · React.js · Node.js · RabbitMQ · RESTful / WebSockets',
    },
    {
      tag: 'SYSTEM // K8S & CLOUD',
      title: 'Cloud Fabric & Orchestration',
      skills: [
        { name: 'Kubernetes (CKA Certified)', level: '~2 Years' },
        { name: 'AWS Cloud (SAP Certified)', level: '~3 Years' },
        { name: 'Google Cloud (PCA Certified)', level: '~3 Years' },
        { name: 'Terraform (IaC Automation)', level: 'Production' },
        { name: 'Docker & Podman', level: '~3 Years' },
      ],
      synopsis:
        'Certified across Kubernetes (CKA), AWS Solutions Architect Professional (SAP), and GCP Professional Cloud Architect (PCA). Designing declarative Infrastructure as Code (IaC) with Terraform, orchestrating production container fabrics, executing complex cross-cloud migrations, and establishing zero-trust security baselines.',
      stack: 'Kubernetes · Terraform · AWS · Google Cloud · Ansible · RBAC & WAF',
    },
    {
      tag: 'SYSTEM // STORAGE & HA',
      title: 'Databases & Resilient Storage',
      skills: [
        { name: 'PostgreSQL', level: '~3 Years' },
        { name: 'Microsoft SQL Server', level: 'Enterprise' },
        { name: 'MongoDB & MySQL', level: '~3 Years' },
        { name: 'Longhorn HA Block Storage', level: 'Enterprise' },
        { name: 'MinIO / S3 Parquet', level: 'Production' },
        { name: 'SeaweedFS (S3-compatible)', level: 'Production' },
        { name: 'RustFS (S3-compatible)', level: 'Production' },
      ],
      synopsis:
        'Structuring highly resilient, low-latency relational and document database layers across PostgreSQL, Microsoft SQL Server, and MongoDB. Deploying cloud-native distributed persistent block storage with Longhorn replication in Kubernetes alongside S3-compatible object storage — MinIO, SeaweedFS, and RustFS — for analytical Parquet data and site media.',
      stack: 'PostgreSQL · SQL Server · MongoDB · Longhorn · MinIO · SeaweedFS · RustFS · S3 · Redis',
    },
  ],
  timeline: [
    {
      tag: 'NODE // CURRENT',
      period: 'NOV 2025 – PRESENT',
      company: 'Tatung System Technologies Inc. (Tatung World Tech)',
      location: 'Zhongshan Dist., Taipei',
      role: 'Full-Stack GenAI Engineer',
      bullets: [
        'Built an enterprise AI Agent-assisted commercial asset analytics platform for a commercial-asset client — 13 functional modules and 21 sidebar pages — owning system design, application development, and infrastructure end to end: hybrid AI Agent, document search, tool calling, <strong>RAG</strong> with hybrid vector + BM25 (PGroonga) retrieval across 8 business entity types, S3-compatible file management, GIS coordinates, agent-based SQL querying, and automated Agent evaluation. Enforced data access through dual-layer guardrails (Row-Level Security + read-only DB account).',
        'Built an internal material automation system that reads purchase orders and quotations and converts them into SAP material master data, assisting 113 users to streamline their workflow: median extraction time 41 seconds versus 15 minutes by hand (~22× faster; 4 of 22 batches routed to manual review).',
        'Extended a 120B model’s usable context from ~30K to 1M tokens on a single H100 by offloading the KV cache to CPU RAM (140 GB) with FP8 KV-cache quantization and Multi-Token Prediction speculative decoding.',
        'Deployed local LLMs on the company’s <strong>RTX PRO 6000</strong> GPUs with Multi-Token Prediction, serving inference via vLLM and llama.cpp in parallel on the same Kubernetes cluster across multiple GPUs.',
        'Delivered container hardening and security scanning for a financial-sector client’s AI platform: 6 hardened SUSE Linux Enterprise 16.1 images (all non-root) with zero vulnerabilities across Trivy, SUSE OVAL and OSV-Scanner, plus zero failures against the PCI-DSS v4.0.1 configuration baseline.',
        'Leading pre-bid architecture design for a financial-sector AI Agent platform: designing the deployment architecture for AI Agent services on Kubernetes, integrating external APIs and a SQL Agent, with Azure OpenAI as the model backend.',
        'Deployed containerized GPU clusters with NVIDIA GPU Operator and <strong>HAMi</strong> vGPU slicing to serve the AI Agent-assisted commercial asset analytics platform’s AI workloads, maximizing compute density across shared GPUs.',
        'Built <strong>WAF (CrowdSec)</strong> and <strong>Vault (OpenBao)</strong> for the AI Agent-assisted commercial asset analytics platform, establishing reliable and secure containerized infrastructure.',
        'Designed the AI Agent-assisted commercial asset analytics platform’s dual messaging layer: RabbitMQ for long-running AI extraction jobs and Valkey Stream for inter-Agent communication and chat state, with task cancellation handled directly by the backend API.',
        'Contributed to an LLM-based business card automation system.',
        'Built a Spring Boot contract-work marketing site with the work group — including its latest-articles section — and shipped an MCP server that lets AI clients create and update articles under admin-issued API keys, with time-limited pre-signed image uploads to S3-compatible RustFS.',
      ],
      stack:
        'React.js, FastAPI, LangGraph, vLLM, llama.cpp, Azure OpenAI, PGroonga, Valkey, RabbitMQ, PostgreSQL, Kubernetes, Kubespray, Helm, NVIDIA GPU Operator, HAMi, Longhorn, CrowdSec, OpenBao',
    },
    {
      tag: 'NODE // TECHNICAL TRAINING',
      period: 'SEP 2026 – DEC 2026',
      company: 'Gtalent Education (大數智能教育)',
      location: 'Pre-recorded online · Part-time (Weekends)',
      role: 'Technical Instructor — NVIDIA NCA-GENL',
      bullets: [
        'Taught the NVIDIA NCA-GENL generative AI associate certification program: structured a 5-module, 32-session curriculum and produced all 32 one-hour pre-recorded online sessions on weekends.',
        'Built the syllabus from NVIDIA’s official NCA-GENL exam study guide, spanning core machine learning, data analysis, experimentation, LLM software development and trustworthy AI, with PyTorch/Keras labs and paper readings from Transformer architectures to KV-cache compression.',
      ],
    },
    {
      tag: 'NODE // ACADEMIC ADVISORY',
      period: 'SEP 2025 – JUN 2026',
      company: 'AIGC Research Club, National Chiayi University',
      location: 'Chiayi City',
      role: 'Faculty Advisor / Technical Consultant',
      bullets: [
        'Invited as faculty advisor and instructor during the club’s founding period, teaching a full-semester hands-on generative AI curriculum with weekly technical workshops.',
        'Taught in person throughout the term, sharing the latest generative AI trends and hands-on practice with members and raising the club’s overall technical level.',
        'Advised club operations and organizational development, helping the club clear the university’s review and run stably.',
      ],
    },
    {
      tag: 'NODE // NATIONAL CYBER SECURITY',
      period: 'MAR 2025 – NOV 2025 (9 MOS)',
      company: 'National Institute of Cyber Security (NICS)',
      location: 'Zhongzheng Dist., Taipei',
      role: 'Software Engineer',
      bullets: [
        '<strong>Cloud Security Baselines</strong>: Drove cloud security initiatives, contributed directly to the development of the <strong>AWS Government Configuration Baseline (GCB)</strong> for national infrastructure, and validated compliant configurations with CloudFormation.',
        '<strong>Cybersecurity Technical Assessment</strong>: Executed <strong>cybersecurity technical assessments</strong> and system security evaluations to identify potential risks and provide remediation recommendations.',
        '<strong>R&D PoC (AI × Full-Stack)</strong>: Participated in an R&D proof-of-concept (PoC) for autonomous AI workflows using <strong>LangGraph</strong> and Multi-Agent LLMs, and built secure serverless and containerized API prototypes with <strong>Next.js, FastAPI, and MongoDB</strong>.',
      ],
      stack:
        'AWS Government Configuration Baseline (GCB), Cybersecurity Technical Assessment, CloudFormation, Python, LangGraph, Next.js, FastAPI, MongoDB',
    },
    {
      tag: 'NODE // CLOUD ARCHITECTURE',
      period: 'JUN 2024 – MAR 2025 (10 MOS)',
      company: 'Acer AEB Subsidiary',
      location: 'Nangang Dist., Taipei',
      role: 'Project Engineer / Software Engineer',
      bullets: [
        'Architected and implemented enterprise GCP and AWS cloud environments, executed complex cross-cloud migrations, and configured secure site-to-site VPNs.',
        'Designed centralized monitoring platforms and deployed production Kubernetes clusters with fine-grained RBAC security policies.',
        'Managed network topology planning and security perimeters: WAF, Firewalls, Load Balancers, and VPC peering.',
        'Authored automated Infrastructure as Code (IaC) with Terraform and resolved mission-critical infrastructure incidents.',
      ],
      stack: 'Kubernetes, GCP, AWS, Terraform, Ansible, WAF, Cloud Architecture',
    },
    {
      tag: 'NODE // RESEARCH & THESIS',
      period: 'SEP 2021 – OCT 2023 (2 YRS 2 MOS)',
      company: 'Information Security Lab, NCYU CSIE',
      location: 'Chiayi City, Taiwan',
      role: "Master's Researcher & Project Assistant",
      bullets: [
        'Conducted advanced research in deep learning and cybersecurity intrusion detection for web application security.',
        'Designed a novel hybrid architecture combining Multi-Model CNN, Bidirectional GRU, and Multi-Head Self-Attention for SQLi and XSS attack detection.',
        "Published peer-reviewed master's thesis research in IEEE Xplore (Doc: 10210155).",
        'Participated as a Graduate Research Assistant in NSTC Project (NSTC 111-2221-E-415-010-, Aug 2022 – Oct 2023): "Realization of Malicious Attack Resistance Secret Sharing and Secure Multiparty Computation in IoT Environment and Its Applications on Privacy Preserving".',
        'Participated as a Graduate Research Assistant in MOST Project (MOST 110-2221-E-415-003-, Aug 2021 – Oct 2022): "High-Performance Attribute-Based Secure Data Sharing and Multicast System with Revocable Access and Partial Encryption/Decryption in IoT via Proxy Server".',
        'Developed machine learning pipelines and research demonstration web platforms with Python, Django, Flask, PyTorch, and TensorFlow.',
      ],
      stack:
        'Python, PyTorch, TensorFlow, Django, Flask, Deep Learning, Secret Sharing, Secure MPC, Attribute-Based Encryption, IEEE Publication',
    },
    {
      tag: 'NODE // EARLY CAREER',
      period: 'DEC 2019 – MAR 2020 (4 MOS)',
      company: 'Ticrown Asset Management Ltd.',
      location: 'Daliao Dist., Kaohsiung City',
      role: 'PHP Assistant Engineer / Web Designer',
      bullets: [
        'Collaborated on the development and UI implementation of a PHP Laravel-based logistics management system for a shipping container enterprise.',
        'Designed database schemas and responsive web views before transitioning to graduate studies in computer science.',
      ],
      stack: 'PHP, Laravel, MySQL, JavaScript, CSS',
    },
  ],
  dispatch: {
    tag: 'TERMINAL // GLOBAL TELEMETRY & DISPATCH NODE',
    telemetry: 'LOC: 25.0330° N, 121.5654° E · UTC+8 · [DRAG & ZOOM ENABLED]',
    locationTitle: 'PRIMARY NODE // TAIPEI, TAIWAN',
    locationText:
      'Stationed in <strong>Taipei, Taiwan (UTC+8)</strong>. Available for on-site & hybrid engineering roles in Taipei, and worldwide remote collaboration across distributed teams.',
    term: [
      { k: '> CANDIDATE:', v: 'Alex.Hsiao (Wei-Chun Hsiao · 蕭維均)' },
      { k: '> LOCATION:', v: 'Taipei, Taiwan (UTC+8 · CST)' },
      { k: '> WORK MODE:', v: 'Taipei Hybrid / On-Site & Global Remote' },
      { k: '> STATUS:', v: 'ONLINE // OPEN FOR SENIOR ROLES' },
      { k: '> EMAIL:', v: 'q123717111@gmail.com' },
      { k: '> PHONE:', v: '+886 0970-565-709' },
    ],
    mail: 'Send Direct Email',
    copyEmail: 'Copy Email',
    copyPhone: 'Copy Phone',
    src: 'GEOJSON 1:110M · ECHARTS MONO TELEMETRY · TAIPEI UTC+8 NODE',
    mapTooltip: 'PRIMARY NODE // TAIPEI, TAIWAN',
    mapSub: '25.0330° N, 121.5654° E · UTC+8 (CST)',
    mapLabel: 'TAIPEI, TAIWAN [UTC+8]',
  },
};

const zhHant: CVData = {
  seo: {
    title: 'Alex.Hsiao（蕭維均 / Wei-Chun Hsiao）— 全端 GenAI 工程師',
    description:
      'Alex.Hsiao（蕭維均 / Wei-Chun Hsiao）的完整履歷與可驗證認證 — 全端 GenAI 工程師。五項已驗證專業認證、ISO/IEC 27001 主導稽核員訓練課程通過（IRCA 登錄待辦理）、IEEE 論文發表，以及約 4.5 年軟體工程經驗。',
  },
  hero: {
    tag: 'SYSTEM // 01 · CANDIDATE PROFILE',
    role: 'FULL-STACK GENAI ENGINEER',
    status: 'ACTIVE // TAIPEI NODE',
    name: 'Alex Hsiao',
    alias: '（蕭維均 / Wei-Chun Hsiao）',
    intro:
      '目前於大同世界科技擔任 <strong>全端 GenAI 工程師</strong>，實務經驗涵蓋全端應用開發、LLM Agent 與 RAG 檢索流程、容器化 GPU 基礎設施（NVIDIA GPU Operator 與 HAMi）、以 LangGraph 打造具狀態的多代理 LLM、分散式微服務，以及 ISO/IEC 27001 安全合規。',
    ledger: [
      { k: 'TARGET ROLES', v: '全端工程師 / GenAI 系統架構師' },
      { k: 'EXPERIENCE', v: '約 3 年企業級全端與 ML 經驗' },
      { k: 'TOTAL EXPERIENCE', v: '約 4.5 年（含碩士研究）' },
      { k: 'EDUCATION', v: '國立嘉義大學資訊工程學系碩士' },
    ],
  },
  sections: {
    portfolio: {
      tag: 'SYSTEM // 02 · SELECTED PORTFOLIO',
      title: '精選作品集',
      desc: '自架系統與開源工程實作。',
    },
    certs: {
      tag: '// 01 · VERIFIED CREDENTIALS',
      title: '五項已驗證認證、訓練課程通過與 IEEE 同儕審查論文',
    },
    training: {
      tag: '// 02 · COMPLETED TRAINING & COURSES',
      title: '受過的訓練與進修課程',
      desc: '涵蓋具身智慧世界模型、LLM 微調、AI 代理與 MCP 的實作課程與結業紀錄。',
    },
    skills: {
      tag: '// 03 · PRODUCTION TECHNICAL TAXONOMY',
      title: '端到端技術棧與基礎設施工具',
    },
    timeline: {
      tag: '// 04 · CAREER CHRONICLE',
      title: '工作經歷與研究軌跡',
    },
    dispatch: {
      tag: '// 05 · DISPATCH & CONTACT',
      title: '直接聯絡管道與合作狀態',
    },
  },
  portfolio: [
    {
      tag: 'PROJECT // 01 · OPEN SOURCE',
      title: 'Apsor Archive',
      subtitle: '專為家庭記憶打造的私有檔案館，由記得每段過往的館員守護。',
      description:
        '基於 FastAPI、React、PostgreSQL 列級安全性（RLS）、pgvector、RustFS 與本地優先嵌入模型（blink-multilingual-64M）建置的 Docker Compose 自架記憶圖書館。六位 AI 館員協作檢索檔案並精確引用原文段落。',
      stack: 'FastAPI · React · PostgreSQL RLS · pgvector · Valkey · RabbitMQ · RustFS · Docker Compose',
      articlePath: '/zh-hant/blog/2026/12-apsor-archive/',
      articleLabel: '閱讀系統介紹文章',
      githubUrl: 'https://github.com/AlexTrinityBlock/apsor-archive',
      githubLabel: '前往 GitHub 儲存庫',
      previews: [
        {
          src: '/images/apsor-archive/fig01-dinner.avif',
          alt: '《食譜的晚宴》：橡木桌旁的六位 AI 館員',
          label: 'FIG 01 // 食譜的晚宴',
        },
        {
          src: '/images/apsor-archive/fig02-chat.avif',
          alt: 'Apsor Archive 主對話介面，Vellum 精確引用原文段落',
          label: 'FIG 02 // 檔案館對話工作室',
        },
      ],
    },
    {
      tag: 'PROJECT // 02 · OPEN SOURCE',
      title: 'know-your-artifact',
      subtitle: '嚴格要求 LLM 在允許工作繼續推進前，確保人類真正理解自己正在創造的東西。',
      description:
        '在缺乏理解的情況下繼續推進是不負責任的，可能導致事故與資源浪費。這個開源 Agent Skill 與 Claude Code Plugin（@alextrinityblock/know-your-artifact v0.1.0，MIT 授權）要求 LLM 以你的語言教會你任何不理解的概念，防止長期的能力退化與自滿懈怠。採用漸進式揭露（Progressive Disclosure）涵蓋程式設計（7 份）、藝術與視覺（2 份）、寫作（3 份）與人類解釋（1 份）指南；支援透過 npx skills add 或 /plugin marketplace add + /plugin install 安裝。',
      stack: 'Agent Skills · Claude Code Plugin · Markdown · GitHub Actions · MIT',
      articlePath: '/zh-hant/blog/2026/12-build-installable-agent-skill/',
      articleLabel: '閱讀系統介紹文章',
      secondaryArticlePath: '/zh-hant/blog/2026/12-know-your-artifact-philosophy/',
      secondaryArticleTag: 'PHILOSOPHY //',
      secondaryArticleLabel: '閱讀設計哲學',
      githubUrl: 'https://github.com/AlexTrinityBlock/know-your-artifact',
      githubLabel: '前往 GitHub 儲存庫',
      previews: [
        {
          src: '/images/know-your-artifact/banner.avif',
          alt: 'know-your-artifact Agent Skill 與 Claude Code Plugin 官方橫幅圖',
          label: 'FIG 01 // KNOW-YOUR-ARTIFACT 橫幅圖',
        },
        {
          src: '/images/know-your-artifact/fig02-progressive-disclosure-tree.svg',
          alt: 'know-your-artifact Agent Skill 漸進式揭露目錄結構圖',
          label: 'FIG 02 // 漸進式揭露結構圖',
        },
      ],
    },
  ],
  certs: [
    {
      tag: 'CREDENTIAL // 01 · GENAI',
      title: 'NVIDIA 生成式 AI 大型語言模型專業認證（NVIDIA Certified Professional: Generative AI LLMs）',
      issuer: 'NVIDIA // CREDLY VERIFIED',
      id: 'f2df353f-b36d-41d5-b652-fbcea74abc6c',
      url: 'https://www.credly.com/badges/f2df353f-b36d-41d5-b652-fbcea74abc6c/public_url',
      image: '/images/certifications/nvidia-genai-llms-full.avif',
      description:
        '驗證在大型語言模型架構的建置、部署與加速上的企業級實力，涵蓋參數高效微調（PEFT/LoRA）、vLLM 與 Triton 推論服務、檢索增強生成（RAG），以及生產環境的 LLM 評估。',
      meta: 'NVIDIA 深度學習機構 · 已驗證',
    },
    {
      tag: 'CREDENTIAL // 02 · CLOUD NATIVE',
      title: 'Kubernetes 管理員認證（Certified Kubernetes Administrator, CKA）',
      issuer: 'LINUX FOUNDATION / CNCF',
      id: 'fcbae132-9ad2-4995-ae14-6feeaa914d28',
      url: 'https://www.credly.com/badges/fcbae132-9ad2-4995-ae14-6feeaa914d28/public_url',
      image: '/images/certifications/cka-full.avif',
      description:
        '證明具備 Kubernetes 叢集架構、核心元件疑難排解、網路（CNI/Ingress）、儲存卷（CSI）、叢集安全、RBAC 策略與容器工作負載維運的生產級能力。',
      meta: 'CNCF · 已驗證',
    },
    {
      tag: 'CREDENTIAL // 03 · CLOUD ARCHITECTURE',
      title: 'AWS 解決方案架構師 – 專業級（AWS Certified Solutions Architect – Professional, SAP）',
      issuer: 'AMAZON WEB SERVICES',
      id: '13a54046-b8d0-40df-9094-8222ec7b0d2e',
      url: 'https://www.credly.com/badges/13a54046-b8d0-40df-9094-8222ec7b0d2e',
      image: '/images/certifications/aws-sap-full.avif',
      description:
        'AWS 最高階專業認證，驗證在多層企業架構、多帳號治理（AWS Control Tower）、高可用性、災難復原、成本最佳化與混合雲遷移上的進階專業。',
      meta: 'Amazon Web Services · SAP-C02 專業級',
    },
    {
      tag: 'CREDENTIAL // 04 · CLOUD ARCHITECTURE',
      title: 'Google Cloud 專業雲端架構師（Google Cloud Professional Cloud Architect, PCA）',
      issuer: 'GOOGLE CLOUD',
      id: 'd0031cb8-c858-4a63-8f54-521020f54a44',
      url: 'https://www.credly.com/badges/d0031cb8-c858-4a63-8f54-521020f54a44',
      image: '/images/certifications/gcp-pca-full.avif',
      description:
        '認證在 Google Cloud Platform 上的整體架構能力，涵蓋 GKE 可擴展微服務拓撲、VPC 網路安全、IAM 最小權限治理、資料遷移管線與企業級可靠性工程。',
      meta: 'Google Cloud 認證 · 專業級',
    },
    {
      tag: 'CREDENTIAL // 05 · SECURITY GOVERNANCE',
      title: 'ISO/IEC 27001 主導稽核員訓練課程通過（ISO/IEC 27001 Lead Auditor Training Course Passed）',
      issuer: 'TKSG // ISMS GOVERNANCE',
      id: '5615205852WH',
      url: 'https://tksg.org/admin/tool/certificate/index.php?code=5615205852WH',
      image: '/images/certifications/iso27001-full.avif',
      description:
        '通過主導稽核員訓練課程考試，驗證對資訊安全管理系統（ISMS）、風險評鑑方法、附錄 A 安全控制實作、合規稽核與安全基線治理的深入掌握。',
      meta: 'TKSG ISMS · 課程考試通過，IRCA 登錄待辦理',
    },
    {
      tag: 'CREDENTIAL // 06 · PYTHON ENGINEERING',
      title: 'PCPP1™ – Python 專業程式設計師認證 Level 1（Certified Professional in Python Programming 1）',
      issuer: 'OPENEDG PYTHON INSTITUTE // CREDLY VERIFIED',
      id: '07249b48-0f1a-4b15-bf4a-f875a4fbec6b',
      url: 'https://www.credly.com/badges/07249b48-0f1a-4b15-bf4a-f875a4fbec6b',
      image: '/images/certifications/python-pcpp-1.avif',
      description:
        'OpenEDG Python Institute 的旗艦專業級認證，驗證進階物件導向程式設計、編碼慣例與設計標準、以標準工具組開發 GUI 應用、網路程式設計基礎（socket、HTTP 方法與 REST 用戶端），以及 Python 標準函式庫的掌握。',
      meta: 'OpenEDG Python Institute · PCPP-32-101 專業級',
    },
    {
      tag: 'PUBLICATION // 07 · IEEE PEER-REVIEWED',
      title: 'IEEE Xplore：SQLi 與 XSS 深度學習偵測論文（Deep Learning for SQLi & XSS Detection）',
      issuer: 'IEEE XPLORE // PEER REVIEWED',
      id: '10210155',
      url: 'https://ieeexplore.ieee.org/abstract/document/10210155',
      image: '/images/paper/paper.avif',
      description:
        '收錄於 IEEE Xplore 的同儕審查研究，提出結合多模型 CNN、雙向 GRU 與多頭自注意力機制的新型混合深度學習架構，用於穩健地即時偵測 SQLi 與 XSS 攻擊。',
      meta: 'IEEE Xplore 文獻 10210155 · 碩士論文',
    },
  ],
  training: [
    {
      tag: 'TRAINING // 01 · PHYSICAL AI',
      title: 'From Perception to Prediction: Developing Physical AI with Cosmos 3',
      issuer: 'NVIDIA DEEP LEARNING INSTITUTE',
      date: '2026-12',
      image: '/images/nvidia-cosmos3-course/17-course-completed.avif',
      description:
        'NVIDIA DLI 雲端實作課程（雙 H100 NVL 環境），涵蓋 Cosmos 3 全模態架構（Edge/Nano/Super）、Reasoner 提示工程、世界資料增強管線、步數蒸餾與統一動作表徵。',
      url: '/zh-hant/blog/2026/12-nvidia-cosmos3-course-experience/',
      urlLabel: '閱讀課程筆記',
      external: false,
      meta: 'NVIDIA DLI · 100% 完課（02:00）',
    },
    {
      tag: 'TRAINING // 02 · LLM COURSE',
      title: 'The LLM Course – Unit 3: Fine-tuning Language Models',
      issuer: 'HUGGING FACE',
      date: '2026-04-12',
      image: '/images/training/hf-llm-unit3.avif',
      description:
        '完成 Hugging Face LLM 課程第三單元成就證書，涵蓋資料集前處理、Trainer API 工作流，以及使用 Transformers 微調預訓練語言模型。',
      url: 'https://huggingface.co/learn/llm-course',
      urlLabel: '課程頁面',
      external: true,
      meta: 'Hugging Face · 成就證書',
    },
    {
      tag: 'TRAINING // 03 · LLM COURSE',
      title: 'The LLM Course – Unit 1: Fundamentals of LLMs',
      issuer: 'HUGGING FACE',
      date: '2026-04-11',
      image: '/images/training/hf-llm-unit1.avif',
      description:
        '完成 Hugging Face LLM 課程第一單元成就證書，涵蓋 Transformer 架構、分詞器（Tokenization）、注意力機制與推論管線。',
      url: 'https://huggingface.co/learn/llm-course',
      urlLabel: '課程頁面',
      external: true,
      meta: 'Hugging Face · 成就證書',
    },
    {
      tag: 'TRAINING // 04 · AI AGENTS',
      title: 'Hugging Face Agents Course – Certificate of Excellence',
      issuer: 'HUGGING FACE',
      date: '2026-04-04',
      image: '/images/training/hf-agents-excellence.avif',
      description:
        '完成 Hugging Face Agents 全套課程並獲頒卓越證書，涵蓋自主式 AI 代理設計、工具呼叫（Tool Calling）、多代理編排與評測實務。',
      url: 'https://huggingface.co/learn/agents-course',
      urlLabel: '課程頁面',
      external: true,
      meta: 'Hugging Face · 卓越證書',
    },
    {
      tag: 'TRAINING // 05 · AI AGENTS',
      title: 'Hugging Face Agents Course – Unit 1: Fundamentals of Agents',
      issuer: 'HUGGING FACE',
      date: '2026-03-29',
      image: '/images/training/hf-agents-unit1.avif',
      description:
        '完成 Hugging Face Agents 課程第一單元成就證書，涵蓋代理迴圈、Thought-Action-Observation 模式、系統提示詞與工具整合。',
      url: 'https://huggingface.co/learn/agents-course',
      urlLabel: '課程頁面',
      external: true,
      meta: 'Hugging Face · 成就證書',
    },
    {
      tag: 'TRAINING // 06 · MCP',
      title: 'The MCP Course – Unit 3: MCP for Production Automation',
      issuer: 'HUGGING FACE',
      date: '2026-03-28',
      image: '/images/training/hf-mcp-unit3.avif',
      description:
        '完成 Hugging Face MCP 課程第三單元成就證書，聚焦將 Model Context Protocol 應用於生產環境自動化流程與工具整合。',
      url: 'https://huggingface.co/learn/mcp-course',
      urlLabel: '課程頁面',
      external: true,
      meta: 'Hugging Face · 成就證書',
    },
    {
      tag: 'TRAINING // 07 · MCP',
      title: 'The MCP Course – Unit 1: Fundamentals of MCP',
      issuer: 'HUGGING FACE',
      date: '2026-03-15',
      image: '/images/training/hf-mcp-unit1.avif',
      description:
        '完成 Hugging Face MCP 課程第一單元成就證書，涵蓋 Model Context Protocol 架構、伺服器、用戶端、Tools、Resources 與 Prompts。',
      url: 'https://huggingface.co/learn/mcp-course',
      urlLabel: '課程頁面',
      external: true,
      meta: 'Hugging Face · 成就證書',
    },
  ],
  skillGroups: [
    {
      tag: 'SYSTEM // ML & INFERENCE',
      title: 'GenAI 與機器學習',
      skills: [
        { name: 'vLLM 推論引擎', level: '企業級' },
        { name: 'LangGraph 多代理系統', level: '生產環境' },
        { name: 'RAG 混合檢索', level: '生產環境' },
        { name: 'LLM Agent 評測', level: '生產環境' },
        { name: 'HAMi vGPU 切分', level: '企業級' },
        { name: 'NVIDIA GPU Operator', level: '生產環境' },
        { name: 'PyTorch 與 TensorFlow', level: '約 3 年' },
      ],
      synopsis:
        '在地端 Kubernetes 上以 NVIDIA GPU Operator 與 HAMi vGPU 切分建構容器化 GPU 基礎設施，最大化運算密度與硬體使用率。以 LangGraph 設計具狀態的多代理協作流程，以 PGroonga 實作向量與 BM25 混合檢索（RAG）、透過 vLLM 提供低延遲串流推論，並以 300 題測試集自動評測 Agent。',
      stack: 'Kubernetes GPU Operator · HAMi · LangGraph · RAG (PGroonga) · vLLM · Valkey · PyTorch · HuggingFace',
    },
    {
      tag: 'SYSTEM // BACKEND & AMQP',
      title: '全端與分散式系統',
      skills: [
        { name: 'Spring Boot / Java', level: '生產環境' },
        { name: 'FastAPI / Python', level: '約 3 年' },
        { name: 'Node.js（非同步執行環境）', level: '約 3 年' },
        { name: 'RabbitMQ（AMQP 訊息中介）', level: '生產環境' },
        { name: 'Django / Flask', level: '約 2 年' },
        { name: 'PHP / Laravel', level: '約 1 年' },
      ],
      synopsis:
        '以 Spring Boot、FastAPI、現代 Node.js 與 React 打造高吞吐、非阻塞的非同步微服務與反應式介面。以 RabbitMQ 實作企業級 AMQP 訊息中介拓撲，解耦關鍵分散式工作負載，確保可靠且容錯的非同步任務執行。',
      stack: 'Spring Boot · Java · FastAPI · Python · React.js · Node.js · RabbitMQ · RESTful / WebSockets',
    },
    {
      tag: 'SYSTEM // K8S & CLOUD',
      title: '雲端架構與編排',
      skills: [
        { name: 'Kubernetes（CKA 認證）', level: '約 2 年' },
        { name: 'AWS 雲端（SAP 認證）', level: '約 3 年' },
        { name: 'Google Cloud（PCA 認證）', level: '約 3 年' },
        { name: 'Terraform（IaC 自動化）', level: '生產環境' },
        { name: 'Docker 與 Podman', level: '約 3 年' },
      ],
      synopsis:
        '取得 Kubernetes（CKA）、AWS 解決方案架構師專業級（SAP）與 GCP 專業雲端架構師（PCA）認證。以 Terraform 設計宣告式基礎設施即程式碼（IaC），編排生產容器環境、執行複雜的跨雲遷移，並建立零信任安全基線。',
      stack: 'Kubernetes · Terraform · AWS · Google Cloud · Ansible · RBAC & WAF',
    },
    {
      tag: 'SYSTEM // STORAGE & HA',
      title: '資料庫與韌性儲存',
      skills: [
        { name: 'PostgreSQL', level: '約 3 年' },
        { name: 'Microsoft SQL Server', level: '企業級' },
        { name: 'MongoDB 與 MySQL', level: '約 3 年' },
        { name: 'Longhorn 高可用區塊儲存', level: '企業級' },
        { name: 'MinIO / S3 Parquet', level: '生產環境' },
        { name: 'SeaweedFS（S3 相容儲存）', level: '生產環境' },
        { name: 'RustFS（S3 相容儲存）', level: '生產環境' },
      ],
      synopsis:
        '在 PostgreSQL、Microsoft SQL Server 與 MongoDB 上建構高韌性、低延遲的關聯式與文件資料庫層。於 Kubernetes 中部署具 Longhorn 複寫的雲原生分散式持久區塊儲存，並以 MinIO、SeaweedFS 與 RustFS 等 S3 相容物件儲存，支援分析用 Parquet 資料與網站媒體。',
      stack: 'PostgreSQL · SQL Server · MongoDB · Longhorn · MinIO · SeaweedFS · RustFS · S3 · Redis',
    },
  ],
  timeline: [
    {
      tag: 'NODE // CURRENT',
      period: '2025 年 11 月 – 迄今',
      company: '大同世界科技（Tatung System Technologies）',
      location: '台北市中山區',
      role: '全端 GenAI 工程師',
      bullets: [
        '為企業客戶建置 AI Agent 輔助商務資產分析平台，含 13 個功能模組與 21 個側邊欄頁面，從系統設計、應用開發到基礎設施建置全程負責：混合 AI Agent、文件搜尋、工具呼叫、橫跨 8 類業務實體的向量與 BM25（PGroonga）混合檢索 <strong>RAG</strong>、S3 相容檔案管理、GIS 地理座標、Agent 式 SQL 查詢，以及 Agent 自動評測；並以雙層防護（Row-Level Security 與唯讀資料庫帳號）管制資料存取。',
        '建置公司內部的物料自動化系統，自動判讀採購單與報價單並轉換為 SAP 物料主檔資料，輔助 113 位使用者優化工作流程：AI 提取中位數 41 秒，人工約需 15 分鐘（約 22 倍速；22 筆批次中 4 筆轉人工複核）。',
        '在單張 H100 上把 120B 模型的可用上下文從約 30K 提升到 1M tokens：將 KV Cache 卸載至 CPU RAM（140 GB），搭配 FP8 KV Cache 量化與 Multi-Token Prediction 投機解碼。',
        '在公司的 <strong>RTX PRO 6000</strong> GPU 上部署本地 LLM 並支援 Multi-Token Prediction，於同一個 Kubernetes 叢集上以多卡平行執行 vLLM 與 llama.cpp 提供推論服務。',
        '為金融業客戶的 AI 平台交付容器加固與安全掃描：6 個 SUSE Linux Enterprise 16.1 加固映像（全部非 root），Trivy、SUSE OVAL 與 OSV-Scanner 掃描 0 漏洞，PCI-DSS v4.0.1 設定基準檢查 0 項失敗。',
        '為金融業客戶進行 AI Agent 平台的前期架構設計：規劃 AI Agent 服務在 Kubernetes 上的部署架構，整合外部 API 與 SQL Agent，並以 Azure OpenAI 作為模型後端。',
        '以 NVIDIA GPU Operator 與 <strong>HAMi</strong> vGPU 切分部署容器化 GPU 叢集，承載該 AI Agent 輔助商務資產分析平台的 AI 工作負載，在共享 GPU 上最大化運算密度。',
        '為該 AI Agent 輔助商務資產分析平台建置 <strong>WAF（CrowdSec）</strong>與 <strong>Vault（OpenBao）</strong>，打造可靠且安全的容器化基礎設施。',
        '設計該 AI Agent 輔助商務資產分析平台的雙訊息架構：以 RabbitMQ 處理長時間的 AI 文件提取任務，以 Valkey Stream 處理 Agent 之間的溝通與對話狀態，任務取消由後端 API 直接處理。',
        '參與基於 LLM 的名片自動化系統建置。',
        '與工作小組共同建置以 Spring Boot 打造的接案宣傳網站（含最新文章專區），並提供 MCP 伺服器讓 AI 用戶端以管理員核發的 API 金鑰新增與更新文章：圖片透過限時預簽 URL 上傳至 S3 相容的 RustFS。',
      ],
      stack:
        'React.js、FastAPI、LangGraph、vLLM、llama.cpp、Azure OpenAI、PGroonga、Valkey、RabbitMQ、PostgreSQL、Kubernetes、Kubespray、Helm、NVIDIA GPU Operator、HAMi、Longhorn、CrowdSec、OpenBao',
    },
    {
      tag: 'NODE // TECHNICAL TRAINING',
      period: '2026 年 9 月 – 2026 年 12 月',
      company: '大數智能教育（Gtalent Education）',
      location: '線上錄播 · 週末兼職',
      role: 'NVIDIA NCA-GENL 生成式 AI 助理級證照班 講師',
      bullets: [
        '講授 NVIDIA NCA-GENL 生成式 AI 助理級證照課程：規劃 5 篇章、32 堂課綱，並於週末兼職完成全部 32 堂各 1 小時的線上錄播課程製作。',
        '依 NVIDIA 官方 NCA-GENL 考試學習手冊規劃課綱，涵蓋機器學習核心、資料分析、實驗實作、LLM 軟體開發與可信賴 AI，搭配 PyTorch／Keras 實作與論文導讀（自 Transformer 架構到 KV Cache 壓縮）。',
      ],
    },
    {
      tag: 'NODE // ACADEMIC ADVISORY',
      period: '2025 年 9 月 – 2026 年 6 月',
      company: '國立嘉義大學 AIGC 研究社',
      location: '嘉義市',
      role: '社團指導老師 / 專業技術顧問（Faculty Advisor）',
      bullets: [
        '於社團草創期受邀擔任指導老師並實際授課完整一學期，規劃生成式 AI 實作課程與每週技術演練。',
        '於學期中親自授課，將生成式 AI 的最新趨勢與實作經驗傳授給社員，提升整體技術水平。',
        '指導社務運作與組織發展，協助社團順利通過校方審核並穩定運作。',
      ],
    },
    {
      tag: 'NODE // NATIONAL CYBER SECURITY',
      period: '2025 年 3 月 – 2025 年 11 月（9 個月）',
      company: '國家資通安全研究院（NICS）',
      location: '台北市中正區',
      role: '軟體工程師',
      bullets: [
        '<strong>雲端安全基準制定</strong>：推動雲端安全計畫，直接參與國家基礎設施的 <strong>AWS 政府組態基準（GCB）</strong>制定，並以 CloudFormation 驗證合規組態。',
        '<strong>資訊安全技術檢測</strong>：執行<strong>資訊安全技術檢測</strong>與系統安全評估，協助發掘潛在風險並提出修補建議。',
        '<strong>前瞻研究計畫 PoC（AI × 全端）</strong>：參與前瞻 AI 研究計畫技術驗證（PoC），使用 <strong>LangGraph</strong> 與多代理 LLM 設計自主工作流程，並以 <strong>Next.js、FastAPI 與 MongoDB</strong> 建構安全的無伺服器與容器化 API 原型。',
      ],
      stack:
        'AWS 政府組態基準（GCB）、資訊安全技術檢測、CloudFormation、Python、LangGraph、Next.js、FastAPI、MongoDB',
    },
    {
      tag: 'NODE // CLOUD ARCHITECTURE',
      period: '2024 年 6 月 – 2025 年 3 月（10 個月）',
      company: 'Acer AEB 子公司',
      location: '台北市南港區',
      role: '專案工程師 / 軟體工程師',
      bullets: [
        '規劃並實作企業級 GCP 與 AWS 雲端環境，執行複雜的跨雲遷移並配置安全的站對站 VPN。',
        '設計集中式監控平台，部署具細緻 RBAC 策略的生產 Kubernetes 叢集。',
        '負責網路拓撲規劃與安全邊界：WAF、防火牆、負載平衡器與 VPC 對等連線。',
        '以 Terraform 撰寫自動化 IaC，並處理關鍵基礎設施事故。',
      ],
      stack: 'Kubernetes、GCP、AWS、Terraform、Ansible、WAF、雲端架構',
    },
    {
      tag: 'NODE // RESEARCH & THESIS',
      period: '2021 年 9 月 – 2023 年 10 月（2 年 2 個月）',
      company: '國立嘉義大學資訊工程學系 資訊安全實驗室',
      location: '嘉義市',
      role: '碩士研究員 / 專案助理',
      bullets: [
        '從事深度學習與網路安全入侵偵測研究，聚焦網頁應用安全。',
        '設計結合多模型 CNN、雙向 GRU 與多頭自注意力的混合架構，用於 SQLi 與 XSS 攻擊偵測。',
        '碩士論文研究發表於 IEEE Xplore（文獻編號 10210155）。',
        '擔任國科會補助專題研究計畫（NSTC 111-2221-E-415-010-，2022 年 8 月 – 2023 年 10 月）碩士班兼任研究助理：「抵抗惡意攻擊之機密分享與安全多方計算於物聯網環境之實現及其在隱私保護之應用」。',
        '擔任科技部補助專題研究計畫（MOST 110-2221-E-415-003-，2021 年 8 月 – 2022 年 10 月）碩士班兼任研究助理：「以代理伺服器建構物聯網中具撤銷存取及部分加解密之高效能屬性基礎安全資料分享及群播系統」。',
        '以 Python、Django、Flask、PyTorch 與 TensorFlow 開發機器學習管線與研究展示平台。',
      ],
      stack:
        'Python、PyTorch、TensorFlow、Django、Flask、深度學習、機密分享、安全多方計算（MPC）、屬性基加密（ABE）、IEEE 論文',
    },
    {
      tag: 'NODE // EARLY CAREER',
      period: '2019 年 12 月 – 2020 年 3 月（4 個月）',
      company: 'Ticrown Asset Management Ltd.',
      location: '高雄市大寮區',
      role: 'PHP 助理工程師 / 網頁設計',
      bullets: [
        '參與貨櫃運輸企業的 PHP Laravel 物流管理系統開發與介面實作。',
        '設計資料庫結構與響應式網頁，隨後轉攻資訊工程研究所。',
      ],
      stack: 'PHP、Laravel、MySQL、JavaScript、CSS',
    },
  ],
  dispatch: {
    tag: 'TERMINAL // GLOBAL TELEMETRY & DISPATCH NODE',
    telemetry: 'LOC: 25.0330° N, 121.5654° E · UTC+8 · [DRAG & ZOOM ENABLED]',
    locationTitle: '主要節點 // 台北，台灣',
    locationText:
      '常駐<strong>台北，台灣（UTC+8）</strong>。可配合台北的到班與混合辦公職務，並支援全球分散式團隊的遠端協作。',
    term: [
      { k: '> 應徵者：', v: 'Alex.Hsiao（蕭維均 / Wei-Chun Hsiao）' },
      { k: '> 地點：', v: '台北，台灣（UTC+8 · CST）' },
      { k: '> 工作模式：', v: '台北混合 / 到班，以及全球遠端' },
      { k: '> 狀態：', v: 'ONLINE // 開放資深職缺' },
      { k: '> 電子郵件：', v: 'q123717111@gmail.com' },
      { k: '> 電話：', v: '+886 0970-565-709' },
    ],
    mail: '直接寄送電子郵件',
    copyEmail: '複製電子郵件',
    copyPhone: '複製電話',
    src: 'GEOJSON 1:110M · ECHARTS MONO TELEMETRY · TAIPEI UTC+8 NODE',
    mapTooltip: '主要節點 // 台北，台灣',
    mapSub: '25.0330° N, 121.5654° E · UTC+8（CST）',
    mapLabel: '台北，台灣 [UTC+8]',
  },
};

const zhHans: CVData = {
  seo: {
    title: 'Alex.Hsiao（萧维均 · 蕭維均 / Wei-Chun Hsiao）— 全栈 GenAI 工程师',
    description:
      'Alex.Hsiao（萧维均 · 蕭維均 / Wei-Chun Hsiao）的完整履历与可验证认证 — 全栈 GenAI 工程师。五项已验证专业认证、ISO/IEC 27001 主任审核员培训课程通过（IRCA 注册待办理）、IEEE 论文发表，以及约 4.5 年软件工程经验。',
  },
  hero: {
    tag: 'SYSTEM // 01 · CANDIDATE PROFILE',
    role: 'FULL-STACK GENAI ENGINEER',
    status: 'ACTIVE // TAIPEI NODE',
    name: 'Alex Hsiao',
    alias: '（萧维均 · 蕭維均 / Wei-Chun Hsiao）',
    intro:
      '目前于大同世界科技担任 <strong>全栈 GenAI 工程师</strong>，实践经验涵盖全栈应用开发、LLM Agent 与 RAG 检索流程、容器化 GPU 基础设施（NVIDIA GPU Operator 与 HAMi）、以 LangGraph 构建有状态的多代理 LLM、分布式微服务，以及 ISO/IEC 27001 安全合规。',
    ledger: [
      { k: 'TARGET ROLES', v: '全栈工程师 / GenAI 系统架构师' },
      { k: 'EXPERIENCE', v: '约 3 年企业级全栈与 ML 经验' },
      { k: 'TOTAL EXPERIENCE', v: '约 4.5 年（含硕士研究）' },
      { k: 'EDUCATION', v: '国立嘉义大学信息工程学系硕士' },
    ],
  },
  sections: {
    portfolio: {
      tag: 'SYSTEM // 02 · SELECTED PORTFOLIO',
      title: '精选作品集',
      desc: '自托管系统与开源工程实践。',
    },
    certs: {
      tag: '// 01 · VERIFIED CREDENTIALS',
      title: '五项已验证认证、培训课程通过与 IEEE 同行评审论文',
    },
    training: {
      tag: '// 02 · COMPLETED TRAINING & COURSES',
      title: '受过的训练与进修课程',
      desc: '涵盖具身智能世界模型、LLM 微调、AI 代理与 MCP 的实作课程与结业记录。',
    },
    skills: {
      tag: '// 03 · PRODUCTION TECHNICAL TAXONOMY',
      title: '端到端技术栈与基础设施工具',
    },
    timeline: {
      tag: '// 04 · CAREER CHRONICLE',
      title: '工作经历与研究轨迹',
    },
    dispatch: {
      tag: '// 05 · DISPATCH & CONTACT',
      title: '直接联系渠道与合作状态',
    },
  },
  portfolio: [
    {
      tag: 'PROJECT // 01 · OPEN SOURCE',
      title: 'Apsor Archive',
      subtitle: '专为家庭记忆打造的私有档案馆，由记得每段过往的馆员守护。',
      description:
        '基于 FastAPI、React、PostgreSQL 行级安全性（RLS）、pgvector、RustFS 与本地优先嵌入模型（blink-multilingual-64M）构建的 Docker Compose 自托管记忆图书馆。六位 AI 馆员协作检索文件并精确引用原文段落。',
      stack: 'FastAPI · React · PostgreSQL RLS · pgvector · Valkey · RabbitMQ · RustFS · Docker Compose',
      articlePath: '/zh-hans/blog/2026/12-apsor-archive/',
      articleLabel: '阅读系统介绍文章',
      githubUrl: 'https://github.com/AlexTrinityBlock/apsor-archive',
      githubLabel: '前往 GitHub 仓库',
      previews: [
        {
          src: '/images/apsor-archive/fig01-dinner.avif',
          alt: '《食谱的晚宴》：橡木桌旁的六位 AI 馆员',
          label: 'FIG 01 // 食谱的晚宴',
        },
        {
          src: '/images/apsor-archive/fig02-chat.avif',
          alt: 'Apsor Archive 主对话界面，Vellum 精确引用原文段落',
          label: 'FIG 02 // 档案馆对话工作室',
        },
      ],
    },
    {
      tag: 'PROJECT // 02 · OPEN SOURCE',
      title: 'know-your-artifact',
      subtitle: '严格要求 LLM 在允许工作继续推进前，确保人类真正理解自己正在创造的东西。',
      description:
        '在缺乏理解的情况下继续推进是不负责任的，可能导致事故与资源浪费。这个开源 Agent Skill 与 Claude Code Plugin（@alextrinityblock/know-your-artifact v0.1.0，MIT 许可）要求 LLM 用你的语言教会你任何不理解的概念，防止长期的能力退化与自满懈怠。采用渐进式披露（Progressive Disclosure）涵盖编程（7 份）、艺术与视觉（2 份）、写作（3 份）与人类解释（1 份）指南；支持通过 npx skills add 或 /plugin marketplace add + /plugin install 安装。',
      stack: 'Agent Skills · Claude Code Plugin · Markdown · GitHub Actions · MIT',
      articlePath: '/zh-hans/blog/2026/12-build-installable-agent-skill/',
      articleLabel: '阅读系统介绍文章',
      secondaryArticlePath: '/zh-hans/blog/2026/12-know-your-artifact-philosophy/',
      secondaryArticleTag: 'PHILOSOPHY //',
      secondaryArticleLabel: '阅读设计哲学',
      githubUrl: 'https://github.com/AlexTrinityBlock/know-your-artifact',
      githubLabel: '前往 GitHub 仓库',
      previews: [
        {
          src: '/images/know-your-artifact/banner.avif',
          alt: 'know-your-artifact Agent Skill 与 Claude Code Plugin 官方横幅图',
          label: 'FIG 01 // KNOW-YOUR-ARTIFACT 横幅图',
        },
        {
          src: '/images/know-your-artifact/fig02-progressive-disclosure-tree.svg',
          alt: 'know-your-artifact Agent Skill 渐进式披露目录结构图',
          label: 'FIG 02 // 渐进式披露结构图',
        },
      ],
    },
  ],
  certs: [
    {
      tag: 'CREDENTIAL // 01 · GENAI',
      title: 'NVIDIA 生成式 AI 大语言模型专业认证（NVIDIA Certified Professional: Generative AI LLMs）',
      issuer: 'NVIDIA // CREDLY VERIFIED',
      id: 'f2df353f-b36d-41d5-b652-fbcea74abc6c',
      url: 'https://www.credly.com/badges/f2df353f-b36d-41d5-b652-fbcea74abc6c/public_url',
      image: '/images/certifications/nvidia-genai-llms-full.avif',
      description:
        '验证在大语言模型架构的构建、部署与加速上的企业级实力，涵盖参数高效微调（PEFT/LoRA）、vLLM 与 Triton 推理服务、检索增强生成（RAG），以及生产环境的 LLM 评估。',
      meta: 'NVIDIA 深度学习机构 · 已验证',
    },
    {
      tag: 'CREDENTIAL // 02 · CLOUD NATIVE',
      title: 'Kubernetes 管理员认证（Certified Kubernetes Administrator, CKA）',
      issuer: 'LINUX FOUNDATION / CNCF',
      id: 'fcbae132-9ad2-4995-ae14-6feeaa914d28',
      url: 'https://www.credly.com/badges/fcbae132-9ad2-4995-ae14-6feeaa914d28/public_url',
      image: '/images/certifications/cka-full.avif',
      description:
        '证明具备 Kubernetes 集群架构、核心组件故障排查、网络（CNI/Ingress）、存储卷（CSI）、集群安全、RBAC 策略与容器工作负载运维的生产级能力。',
      meta: 'CNCF · 已验证',
    },
    {
      tag: 'CREDENTIAL // 03 · CLOUD ARCHITECTURE',
      title: 'AWS 解决方案架构师 – 专业级（AWS Certified Solutions Architect – Professional, SAP）',
      issuer: 'AMAZON WEB SERVICES',
      id: '13a54046-b8d0-40df-9094-8222ec7b0d2e',
      url: 'https://www.credly.com/badges/13a54046-b8d0-40df-9094-8222ec7b0d2e',
      image: '/images/certifications/aws-sap-full.avif',
      description:
        'AWS 最高阶专业认证，验证在多层级企业架构、多账号治理（AWS Control Tower）、高可用性、灾难恢复、成本优化与混合云迁移上的进阶专业。',
      meta: 'Amazon Web Services · SAP-C02 专业级',
    },
    {
      tag: 'CREDENTIAL // 04 · CLOUD ARCHITECTURE',
      title: 'Google Cloud 专业云架构师（Google Cloud Professional Cloud Architect, PCA）',
      issuer: 'GOOGLE CLOUD',
      id: 'd0031cb8-c858-4a63-8f54-521020f54a44',
      url: 'https://www.credly.com/badges/d0031cb8-c858-4a63-8f54-521020f54a44',
      image: '/images/certifications/gcp-pca-full.avif',
      description:
        '认证在 Google Cloud Platform 上的整体架构能力，涵盖 GKE 可扩展微服务拓扑、VPC 网络安全、IAM 最小权限治理、数据迁移管道与企业级可靠性工程。',
      meta: 'Google Cloud 认证 · 专业级',
    },
    {
      tag: 'CREDENTIAL // 05 · SECURITY GOVERNANCE',
      title: 'ISO/IEC 27001 主任审核员培训课程通过（ISO/IEC 27001 Lead Auditor Training Course Passed）',
      issuer: 'TKSG // ISMS GOVERNANCE',
      id: '5615205852WH',
      url: 'https://tksg.org/admin/tool/certificate/index.php?code=5615205852WH',
      image: '/images/certifications/iso27001-full.avif',
      description:
        '通过主任审核员培训课程考试，验证对信息安全管理体系（ISMS）、风险评估方法、附录 A 安全控制实现、合规审核与安全基线治理的深入掌握。',
      meta: 'TKSG ISMS · 课程考试通过，IRCA 注册待办理',
    },
    {
      tag: 'CREDENTIAL // 06 · PYTHON ENGINEERING',
      title: 'PCPP1™ – Python 专业程序员认证 Level 1（Certified Professional in Python Programming 1）',
      issuer: 'OPENEDG PYTHON INSTITUTE // CREDLY VERIFIED',
      id: '07249b48-0f1a-4b15-bf4a-f875a4fbec6b',
      url: 'https://www.credly.com/badges/07249b48-0f1a-4b15-bf4a-f875a4fbec6b',
      image: '/images/certifications/python-pcpp-1.avif',
      description:
        'OpenEDG Python Institute 的旗舰专业级认证，验证进阶面向对象编程、编码规范与设计标准、以标准工具包开发 GUI 应用、网络编程基础（socket、HTTP 方法与 REST 客户端），以及 Python 标准库的掌握。',
      meta: 'OpenEDG Python Institute · PCPP-32-101 专业级',
    },
    {
      tag: 'PUBLICATION // 07 · IEEE PEER-REVIEWED',
      title: 'IEEE Xplore：SQLi 与 XSS 深度学习检测论文（Deep Learning for SQLi & XSS Detection）',
      issuer: 'IEEE XPLORE // PEER REVIEWED',
      id: '10210155',
      url: 'https://ieeexplore.ieee.org/abstract/document/10210155',
      image: '/images/paper/paper.avif',
      description:
        '收录于 IEEE Xplore 的同行评审研究，提出结合多模型 CNN、双向 GRU 与多头自注意力机制的新型混合深度学习架构，用于稳健地实时检测 SQLi 与 XSS 攻击。',
      meta: 'IEEE Xplore 文献 10210155 · 硕士论文',
    },
  ],
  training: [
    {
      tag: 'TRAINING // 01 · PHYSICAL AI',
      title: 'From Perception to Prediction: Developing Physical AI with Cosmos 3',
      issuer: 'NVIDIA DEEP LEARNING INSTITUTE',
      date: '2026-12',
      image: '/images/nvidia-cosmos3-course/17-course-completed.avif',
      description:
        'NVIDIA DLI 云端实作课程（双 H100 NVL 环境），涵盖 Cosmos 3 全模态架构（Edge/Nano/Super）、Reasoner 提示工程、世界数据增强管线、步数蒸馏与统一动作表征。',
      url: '/zh-hans/blog/2026/12-nvidia-cosmos3-course-experience/',
      urlLabel: '阅读课程笔记',
      external: false,
      meta: 'NVIDIA DLI · 100% 完课（02:00）',
    },
    {
      tag: 'TRAINING // 02 · LLM COURSE',
      title: 'The LLM Course – Unit 3: Fine-tuning Language Models',
      issuer: 'HUGGING FACE',
      date: '2026-04-12',
      image: '/images/training/hf-llm-unit3.avif',
      description:
        '完成 Hugging Face LLM 课程第三单元成就证书，涵盖数据集预处理、Trainer API 工作流，以及使用 Transformers 微调预训练语言模型。',
      url: 'https://huggingface.co/learn/llm-course',
      urlLabel: '课程页面',
      external: true,
      meta: 'Hugging Face · 成就证书',
    },
    {
      tag: 'TRAINING // 03 · LLM COURSE',
      title: 'The LLM Course – Unit 1: Fundamentals of LLMs',
      issuer: 'HUGGING FACE',
      date: '2026-04-11',
      image: '/images/training/hf-llm-unit1.avif',
      description:
        '完成 Hugging Face LLM 课程第一单元成就证书，涵盖 Transformer 架构、分词器（Tokenization）、注意力机制与推理管线。',
      url: 'https://huggingface.co/learn/llm-course',
      urlLabel: '课程页面',
      external: true,
      meta: 'Hugging Face · 成就证书',
    },
    {
      tag: 'TRAINING // 04 · AI AGENTS',
      title: 'Hugging Face Agents Course – Certificate of Excellence',
      issuer: 'HUGGING FACE',
      date: '2026-04-04',
      image: '/images/training/hf-agents-excellence.avif',
      description:
        '完成 Hugging Face Agents 全套课程并获颁卓越证书，涵盖自主式 AI 代理设计、工具调用（Tool Calling）、多代理编排与评测实务。',
      url: 'https://huggingface.co/learn/agents-course',
      urlLabel: '课程页面',
      external: true,
      meta: 'Hugging Face · 卓越证书',
    },
    {
      tag: 'TRAINING // 05 · AI AGENTS',
      title: 'Hugging Face Agents Course – Unit 1: Fundamentals of Agents',
      issuer: 'HUGGING FACE',
      date: '2026-03-29',
      image: '/images/training/hf-agents-unit1.avif',
      description:
        '完成 Hugging Face Agents 课程第一单元成就证书，涵盖代理循环、Thought-Action-Observation 模式、系统提示词与工具集成。',
      url: 'https://huggingface.co/learn/agents-course',
      urlLabel: '课程页面',
      external: true,
      meta: 'Hugging Face · 成就证书',
    },
    {
      tag: 'TRAINING // 06 · MCP',
      title: 'The MCP Course – Unit 3: MCP for Production Automation',
      issuer: 'HUGGING FACE',
      date: '2026-03-28',
      image: '/images/training/hf-mcp-unit3.avif',
      description:
        '完成 Hugging Face MCP 课程第三单元成就证书，聚焦将 Model Context Protocol 应用于生产环境自动化流程与工具集成。',
      url: 'https://huggingface.co/learn/mcp-course',
      urlLabel: '课程页面',
      external: true,
      meta: 'Hugging Face · 成就证书',
    },
    {
      tag: 'TRAINING // 07 · MCP',
      title: 'The MCP Course – Unit 1: Fundamentals of MCP',
      issuer: 'HUGGING FACE',
      date: '2026-03-15',
      image: '/images/training/hf-mcp-unit1.avif',
      description:
        '完成 Hugging Face MCP 课程第一单元成就证书，涵盖 Model Context Protocol 架构、服务器、客户端、Tools、Resources 与 Prompts。',
      url: 'https://huggingface.co/learn/mcp-course',
      urlLabel: '课程页面',
      external: true,
      meta: 'Hugging Face · 成就证书',
    },
  ],
  skillGroups: [
    {
      tag: 'SYSTEM // ML & INFERENCE',
      title: 'GenAI 与机器学习',
      skills: [
        { name: 'vLLM 推理引擎', level: '企业级' },
        { name: 'LangGraph 多代理系统', level: '生产环境' },
        { name: 'RAG 混合检索', level: '生产环境' },
        { name: 'LLM Agent 评测', level: '生产环境' },
        { name: 'HAMi vGPU 切分', level: '企业级' },
        { name: 'NVIDIA GPU Operator', level: '生产环境' },
        { name: 'PyTorch 与 TensorFlow', level: '约 3 年' },
      ],
      synopsis:
        '在地端 Kubernetes 上以 NVIDIA GPU Operator 与 HAMi vGPU 切分构建容器化 GPU 基础设施，最大化计算密度与硬件利用率。以 LangGraph 设计有状态的多代理协作流程，以 PGroonga 实现向量与 BM25 混合检索（RAG）、通过 vLLM 提供低延迟流式推理，并以 300 题测试集自动评测 Agent。',
      stack: 'Kubernetes GPU Operator · HAMi · LangGraph · RAG (PGroonga) · vLLM · Valkey · PyTorch · HuggingFace',
    },
    {
      tag: 'SYSTEM // BACKEND & AMQP',
      title: '全栈与分布式系统',
      skills: [
        { name: 'Spring Boot / Java', level: '生产环境' },
        { name: 'FastAPI / Python', level: '约 3 年' },
        { name: 'Node.js（异步运行时）', level: '约 3 年' },
        { name: 'RabbitMQ（AMQP 消息中间件）', level: '生产环境' },
        { name: 'Django / Flask', level: '约 2 年' },
        { name: 'PHP / Laravel', level: '约 1 年' },
      ],
      synopsis:
        '以 Spring Boot、FastAPI、现代 Node.js 与 React 打造高吞吐、非阻塞的异步微服务与响应式界面。以 RabbitMQ 实现企业级 AMQP 消息中间件拓扑，解耦关键分布式工作负载，确保可靠且容错的异步任务执行。',
      stack: 'Spring Boot · Java · FastAPI · Python · React.js · Node.js · RabbitMQ · RESTful / WebSockets',
    },
    {
      tag: 'SYSTEM // K8S & CLOUD',
      title: '云架构与编排',
      skills: [
        { name: 'Kubernetes（CKA 认证）', level: '约 2 年' },
        { name: 'AWS 云（SAP 认证）', level: '约 3 年' },
        { name: 'Google Cloud（PCA 认证）', level: '约 3 年' },
        { name: 'Terraform（IaC 自动化）', level: '生产环境' },
        { name: 'Docker 与 Podman', level: '约 3 年' },
      ],
      synopsis:
        '取得 Kubernetes（CKA）、AWS 解决方案架构师专业级（SAP）与 GCP 专业云架构师（PCA）认证。以 Terraform 设计声明式基础设施即代码（IaC），编排生产容器环境、执行复杂的跨云迁移，并建立零信任安全基线。',
      stack: 'Kubernetes · Terraform · AWS · Google Cloud · Ansible · RBAC & WAF',
    },
    {
      tag: 'SYSTEM // STORAGE & HA',
      title: '数据库与韧性存储',
      skills: [
        { name: 'PostgreSQL', level: '约 3 年' },
        { name: 'Microsoft SQL Server', level: '企业级' },
        { name: 'MongoDB 与 MySQL', level: '约 3 年' },
        { name: 'Longhorn 高可用块存储', level: '企业级' },
        { name: 'MinIO / S3 Parquet', level: '生产环境' },
        { name: 'SeaweedFS（S3 兼容存储）', level: '生产环境' },
        { name: 'RustFS（S3 兼容存储）', level: '生产环境' },
      ],
      synopsis:
        '在 PostgreSQL、Microsoft SQL Server 与 MongoDB 上构建高韧性、低延迟的关系型与文档数据库层。在 Kubernetes 中部署具备 Longhorn 复制的云原生分布式持久块存储，并以 MinIO、SeaweedFS 与 RustFS 等 S3 兼容对象存储，支持分析用 Parquet 数据与网站媒体。',
      stack: 'PostgreSQL · SQL Server · MongoDB · Longhorn · MinIO · SeaweedFS · RustFS · S3 · Redis',
    },
  ],
  timeline: [
    {
      tag: 'NODE // CURRENT',
      period: '2025 年 11 月 – 至今',
      company: '大同世界科技（Tatung System Technologies）',
      location: '台北市中山区',
      role: '全栈 GenAI 工程师',
      bullets: [
        '为企业客户构建 AI Agent 辅助商务资产分析平台，含 13 个功能模块与 21 个侧边栏页面，从系统设计、应用开发到基础设施建设全程负责：混合 AI Agent、文档搜索、工具调用、横跨 8 类业务实体的向量与 BM25（PGroonga）混合检索 <strong>RAG</strong>、S3 兼容文件管理、GIS 地理坐标、Agent 式 SQL 查询，以及 Agent 自动评测；并以双层防护（Row-Level Security 与只读数据库账号）管控数据访问。',
        '构建公司内部的物料自动化系统，自动判读采购单与报价单并转换为 SAP 物料主档数据，辅助 113 位使用者优化工作流程：AI 提取中位数 41 秒，人工约需 15 分钟（约 22 倍速；22 笔批次中 4 笔转人工复核）。',
        '在单张 H100 上把 120B 模型的可用上下文从约 30K 提升到 1M tokens：将 KV Cache 卸载至 CPU RAM（140 GB），搭配 FP8 KV Cache 量化与 Multi-Token Prediction 投机解码。',
        '在公司的 <strong>RTX PRO 6000</strong> GPU 上部署本地 LLM 并支持 Multi-Token Prediction，于同一个 Kubernetes 集群上以多卡并行运行 vLLM 与 llama.cpp 提供推理服务。',
        '为金融业客户的 AI 平台交付容器加固与安全扫描：6 个 SUSE Linux Enterprise 16.1 加固镜像（全部非 root），Trivy、SUSE OVAL 与 OSV-Scanner 扫描 0 漏洞，PCI-DSS v4.0.1 配置基线检查 0 项失败。',
        '为金融业客户进行 AI Agent 平台的前期架构设计：规划 AI Agent 服务在 Kubernetes 上的部署架构，整合外部 API 与 SQL Agent，并以 Azure OpenAI 作为模型后端。',
        '以 NVIDIA GPU Operator 与 <strong>HAMi</strong> vGPU 切分部署容器化 GPU 集群，承载该 AI Agent 辅助商务资产分析平台的 AI 工作负载，在共享 GPU 上最大化计算密度。',
        '为该 AI Agent 辅助商务资产分析平台搭建 <strong>WAF（CrowdSec）</strong>与 <strong>Vault（OpenBao）</strong>，打造可靠且安全的容器化基础设施。',
        '设计该 AI Agent 辅助商务资产分析平台的双消息架构：以 RabbitMQ 处理长时间的 AI 文档提取任务，以 Valkey Stream 处理 Agent 之间的通信与对话状态，任务取消由后端 API 直接处理。',
        '参与基于 LLM 的名片自动化系统搭建。',
        '与工作小组共同搭建以 Spring Boot 打造的接案宣传网站（含最新文章专区），并提供 MCP 服务器让 AI 客户端以管理员签发的 API 密钥新增与更新文章：图片通过限时预签名 URL 上传至 S3 兼容的 RustFS。',
      ],
      stack:
        'React.js、FastAPI、LangGraph、vLLM、llama.cpp、Azure OpenAI、PGroonga、Valkey、RabbitMQ、PostgreSQL、Kubernetes、Kubespray、Helm、NVIDIA GPU Operator、HAMi、Longhorn、CrowdSec、OpenBao',
    },
    {
      tag: 'NODE // TECHNICAL TRAINING',
      period: '2026 年 9 月 – 2026 年 12 月',
      company: '大数智能教育（Gtalent Education）',
      location: '线上录播 · 周末兼职',
      role: 'NVIDIA NCA-GENL 生成式 AI 助理级证照班 讲师',
      bullets: [
        '讲授 NVIDIA NCA-GENL 生成式 AI 助理级证照课程：规划 5 篇章、32 堂课纲，并于周末兼职完成全部 32 堂各 1 小时的线上录播课程制作。',
        '依 NVIDIA 官方 NCA-GENL 考试学习手册规划课纲，涵盖机器学习核心、数据分析、实验实作、LLM 软件开发与可信赖 AI，搭配 PyTorch／Keras 实作与论文导读（自 Transformer 架构到 KV Cache 压缩）。',
      ],
    },
    {
      tag: 'NODE // ACADEMIC ADVISORY',
      period: '2025 年 9 月 – 2026 年 6 月',
      company: '国立嘉义大学 AIGC 研究社',
      location: '嘉义市',
      role: '社团指导老师 / 专业技术顾问（Faculty Advisor）',
      bullets: [
        '在社团草创期受邀担任指导老师并实际授课完整一学期，规划生成式 AI 实战课程与每周技术演练。',
        '于学期中亲自授课，将生成式 AI 的最新趋势与实作经验传授给社员，提升整体技术水平。',
        '指导社务运作与组织发展，协助社团通过校方审核并稳定运作。',
      ],
    },
    {
      tag: 'NODE // NATIONAL CYBER SECURITY',
      period: '2025 年 3 月 – 2025 年 11 月（9 个月）',
      company: '国家资通安全研究院（NICS）',
      location: '台北市中正区',
      role: '软件工程师',
      bullets: [
        '<strong>云安全基线制定</strong>：推动云安全计划，直接参与国家基础设施的 <strong>AWS 政府配置基线（GCB）</strong>制定，并以 CloudFormation 验证合规配置。',
        '<strong>信息安全技术检测</strong>：执行<strong>信息安全技术检测</strong>与系统安全评估，协助发掘潜在风险并提出修复建议。',
        '<strong>前瞻研究计划 PoC（AI × 全栈）</strong>：参与前瞻 AI 研究计划技术验证（PoC），使用 <strong>LangGraph</strong> 与多代理 LLM 设计自主工作流，并以 <strong>Next.js、FastAPI 与 MongoDB</strong> 构建安全的无服务器与容器化 API 原型。',
      ],
      stack:
        'AWS 政府配置基线（GCB）、信息安全技术检测、CloudFormation、Python、LangGraph、Next.js、FastAPI、MongoDB',
    },
    {
      tag: 'NODE // CLOUD ARCHITECTURE',
      period: '2024 年 6 月 – 2025 年 3 月（10 个月）',
      company: 'Acer AEB 子公司',
      location: '台北市南港区',
      role: '项目工程师 / 软件工程师',
      bullets: [
        '规划并实现企业级 GCP 与 AWS 云环境，执行复杂的跨云迁移并配置安全的站点到站点 VPN。',
        '设计集中式监控平台，部署具备精细 RBAC 策略的生产 Kubernetes 集群。',
        '负责网络拓扑规划与安全边界：WAF、防火墙、负载均衡器与 VPC 对等连接。',
        '以 Terraform 编写自动化 IaC，并处理关键基础设施事故。',
      ],
      stack: 'Kubernetes、GCP、AWS、Terraform、Ansible、WAF、云架构',
    },
    {
      tag: 'NODE // RESEARCH & THESIS',
      period: '2021 年 9 月 – 2023 年 10 月（2 年 2 个月）',
      company: '国立嘉义大学信息工程学系 信息安全实验室',
      location: '嘉义市',
      role: '硕士研究员 / 项目助理',
      bullets: [
        '从事深度学习与网络安全入侵检测研究，聚焦 Web 应用安全。',
        '设计结合多模型 CNN、双向 GRU 与多头自注意力的混合架构，用于 SQLi 与 XSS 攻击检测。',
        '硕士论文研究发表于 IEEE Xplore（文献编号 10210155）。',
        '担任国科会补助专题研究计划（NSTC 111-2221-E-415-010-，2022 年 8 月 – 2023 年 10 月）硕士班兼任研究助理：「抵抗恶意攻击之机密分享与安全多方计算于物联网环境之实现及其在隐私保护之应用」。',
        '担任科技部补助专题研究计划（MOST 110-2221-E-415-003-，2021 年 8 月 – 2022 年 10 月）硕士班兼任研究助理：「以代理服务器建构物联网中具撤销存取及部分加解密之高效能属性基础安全资料分享及群播系统」。',
        '以 Python、Django、Flask、PyTorch 与 TensorFlow 开发机器学习管道与研究展示平台。',
      ],
      stack:
        'Python、PyTorch、TensorFlow、Django、Flask、深度学习、机密分享、安全多方计算（MPC）、属性基加密（ABE）、IEEE 论文',
    },
    {
      tag: 'NODE // EARLY CAREER',
      period: '2019 年 12 月 – 2020 年 3 月（4 个月）',
      company: 'Ticrown Asset Management Ltd.',
      location: '高雄市大寮区',
      role: 'PHP 助理工程师 / 网页设计',
      bullets: [
        '参与集装箱运输企业的 PHP Laravel 物流管理系统开发与界面实现。',
        '设计数据库结构与响应式网页，随后转攻信息工程研究所。',
      ],
      stack: 'PHP、Laravel、MySQL、JavaScript、CSS',
    },
  ],
  dispatch: {
    tag: 'TERMINAL // GLOBAL TELEMETRY & DISPATCH NODE',
    telemetry: 'LOC: 25.0330° N, 121.5654° E · UTC+8 · [DRAG & ZOOM ENABLED]',
    locationTitle: '主要节点 // 台北，台湾',
    locationText:
      '常驻<strong>台北，台湾（UTC+8）</strong>。可配合台北的到岗与混合办公职位，并支持全球分布式团队的远程协作。',
    term: [
      { k: '> 应聘者：', v: 'Alex.Hsiao（萧维均 · 蕭維均 / Wei-Chun Hsiao）' },
      { k: '> 地点：', v: '台北，台湾（UTC+8 · CST）' },
      { k: '> 工作模式：', v: '台北混合 / 到岗，以及全球远程' },
      { k: '> 状态：', v: 'ONLINE // 开放资深职位' },
      { k: '> 电子邮件：', v: 'q123717111@gmail.com' },
      { k: '> 电话：', v: '+886 0970-565-709' },
    ],
    mail: '直接发送电子邮件',
    copyEmail: '复制电子邮件',
    copyPhone: '复制电话',
    src: 'GEOJSON 1:110M · ECHARTS MONO TELEMETRY · TAIPEI UTC+8 NODE',
    mapTooltip: '主要节点 // 台北，台湾',
    mapSub: '25.0330° N, 121.5654° E · UTC+8（CST）',
    mapLabel: '台北，台湾 [UTC+8]',
  },
};

export const cv: Record<Lang, CVData> = {
  en,
  'zh-hant': zhHant,
  'zh-hans': zhHans,
};

export function getCV(lang: Lang): CVData {
  return cv[lang];
}
