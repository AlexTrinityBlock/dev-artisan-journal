---
title: "Exploring File Uploads and Downloads in MCP: How io.modelcontextprotocol/files Moves Big Files Without Blowing Up Your LLM"
description: "A plain-English yet protocol-deep guide to the official MCP File Uploads and Downloads extension (io.modelcontextprotocol/files) — covering x-mcp-file, stateless MRTR retries, direct HTTPS transfers, credentials omit vs. include, security walls, and two interactive HTML/CSS/JS labs."
pubDate: 2026-11-30T04:07:10+01:00
category: "AI"
tags: ["MCP", "AI Agents", "Protocol", "Security", "HTTP", "JSON-RPC"]
keywords: ["Model Context Protocol (MCP)", "io.modelcontextprotocol/files", "x-mcp-file", "MRTR", "MCP File Uploads", "HTTPS Direct Transfer", "Agentic AI", "Application Security", "AI Engineer", "System Design"]
featured: false
author: "Alex.Hsiao"
readTime: "13 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official Model Context Protocol Blog banner for Exploring File Uploads and Downloads in MCP by Den Delimarsky and Wil St. Charles (November 10, 2026)"
---

# Exploring File Uploads and Downloads in MCP: How io.modelcontextprotocol/files Moves Big Files Without Blowing Up Your LLM

If you have ever tried to make an AI agent save a 40 MB PDF to cloud storage, pull a 200 MB CSV into a code sandbox, or upload a zipped HTML presentation through the **Model Context Protocol (MCP)**, you immediately ran into an awkward truth: **moving binary files inside an AI agent protocol is nothing like adding an `<input type="file">` to a web form.**

Think of it like talking to a hotel concierge (**the LLM**) through a tiny voice intercom (**the context window and JSON-RPC control channel**) while trying to store a heavy 40 kg suitcase (**your PDF or CSV**) in the vault. The naive workaround — Base64-encoding the file and stuffing it through the model or JSON-RPC — is like reading every single atom of the suitcase aloud through the intercom (+33.3% heavier in Base64!), only to reach the end and hear the clerk say: *"Sorry, that vault is read-only."*

On November 10, 2026, MCP Lead Maintainer **Den Delimarsky** and Google's **Wil St. Charles** — writing on behalf of the **MCP File Uploads Working Group** — published an official deep dive introducing the experimental **`io.modelcontextprotocol/files`** extension. Instead of stuffing suitcases through the intercom, MCP hands out a **baggage tag and a boarding pass**: the model only refers to a handle, the host sends tiny metadata first so the server can fail fast on permissions or quota, and the actual binary bytes fly **directly between the client and storage over HTTPS** — completely outside JSON-RPC and completely outside LLM context.

<div class="mfu-tldr">
  <span class="mfu-tldr-kicker">30-SECOND TL;DR // IO.MODELCONTEXTPROTOCOL/FILES</span>
  <h3 class="mfu-tldr-title">The Core Idea in One Paragraph</h3>
  <p>Targeting MCP protocol revision <strong><code>2026-07-28</code> and later</strong> (building on <strong>SEP-2356</strong> and <strong>SEP-2631</strong>, aiming to stabilize before the end of 2026), <code>io.modelcontextprotocol/files</code> cleanly splits file transfers into a <strong>Control Plane</strong> (JSON-RPC metadata, <code>x-mcp-file</code> schemas, <code>upload_required</code>, tamper-proof <code>requestState</code>, and <code>_meta.downloads</code>) and a <strong>Data Plane</strong> (direct HTTPS <code>PUT</code>/<code>POST</code>/<code>GET</code> binary streams). Small files within <code>maxInlineBytes</code> can still ride inline as Base64 in one round-trip, while large files bypass both the LLM context window (<strong>0 file tokens</strong>) and stateless MCP server memory (<strong>0 MB buffered</strong>).</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Official MCP Blog Post (Nov 10, 2026)</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads/blob/main/specification/draft/file-uploads.md">Draft Specification (file-uploads.md)</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads">Experimental Extension Repository</a> · <a href="https://modelcontextprotocol.io/community/working-groups/file-uploads">File Uploads Working Group</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MCP Multi Round-Trip Requests (MRTR)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2356">SEP-2356</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2631">SEP-2631</a></p>

Before diving into the wire JSON and security boundaries, try **Interactive Lab 01** below. Pick any of the exact file examples from the MCP blog and draft specification (from a `0 B` empty marker and a `200 KiB` inline CSV up to the `41.2 MB` `Q3 report.pdf` and `200 MiB` `q3-orders.csv`), tweak the server's `maxInlineBytes` and `x-mcp-file.maxSize`, and watch how the routing verdict, wire payload, LLM context pressure, and server RAM change immediately.

<section class="mfu-lab" data-mfu-sim data-lang="en" aria-labelledby="mfu-lab1-title">
  <div class="mfu-lab-head">
    <div>
      <span class="mfu-lab-kicker">LIVE INTERACTIVE LAB // 01 · TRANSFER STRATEGY &amp; OVERHEAD SIMULATOR</span>
      <h3 class="mfu-lab-title" id="mfu-lab1-title">Inline Base64 vs. Out-of-Band HTTPS: Which Path Does MCP Pick?</h3>
      <p class="mfu-lab-sub">Modeled directly on the exact routing thresholds in <code>io.modelcontextprotocol/files</code> (<code>maxInlineBytes</code> vs. <code>x-mcp-file.maxSize</code> vs. <code>size === 0</code>).</p>
    </div>
    <span class="mfu-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <span class="mfu-section-label">1. Pick a Real-World File Scenario (Official Blog &amp; Spec Examples)</span>
  <div class="mfu-chip-row" role="group" aria-label="Select file preset">
    <button type="button" class="mfu-chip" data-mfu-preset="empty" aria-pressed="false">Empty Marker (0 B)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="receipt" aria-pressed="false">Invoice JSON (48 KiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="csv200k" aria-pressed="false">Spec Inline CSV (200 KiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="pdf40m" aria-pressed="true">Blog Q3 Report PDF (39.3 MiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="csv200m" aria-pressed="false">Blog Orders CSV (200 MiB)</button>
  </div>
  <div class="mfu-controls-grid">
    <div>
      <div class="mfu-slider-head">
        <span class="mfu-section-label">2. Custom Decoded File Size</span>
        <span class="mfu-slider-val" data-mfu-size-val>39.3 MiB</span>
      </div>
      <input type="range" class="mfu-range" data-mfu-size min="0" max="9" step="1" value="5" aria-label="Decoded file size" />
      <div class="mfu-range-ticks"><span>0 B</span><span>48K</span><span>200K</span><span>1M</span><span>5M</span><span>39M</span><span>100M</span><span>150M</span><span>200M</span><span>250M</span></div>
    </div>
    <div>
      <div class="mfu-policy-group">
        <span class="mfu-section-label">3. Server maxInlineBytes</span>
        <div class="mfu-chip-row" role="group" aria-label="Server maxInlineBytes">
          <button type="button" class="mfu-chip" data-mfu-inline="0" aria-pressed="false">0 B (OOB Only)</button>
          <button type="button" class="mfu-chip" data-mfu-inline="1048576" aria-pressed="true">1 MiB (Spec)</button>
          <button type="button" class="mfu-chip" data-mfu-inline="5242880" aria-pressed="false">5 MiB</button>
        </div>
      </div>
      <div class="mfu-policy-group">
        <span class="mfu-section-label">4. Tool x-mcp-file.maxSize</span>
        <div class="mfu-chip-row" role="group" aria-label="Tool maxSize">
          <button type="button" class="mfu-chip" data-mfu-max="10485760" aria-pressed="false">10 MiB</button>
          <button type="button" class="mfu-chip" data-mfu-max="157286400" aria-pressed="true">150 MiB (Blog)</button>
          <button type="button" class="mfu-chip" data-mfu-max="524288000" aria-pressed="false">500 MiB</button>
        </div>
      </div>
    </div>
  </div>
  <div class="mfu-metrics-grid">
    <div class="mfu-metric mfu-metric--ink">
      <span class="mfu-metric-k">MCP Routing Decision</span>
      <span class="mfu-metric-v" data-mfu-out="route">—</span>
      <p class="mfu-metric-note" data-mfu-out="route-note">—</p>
    </div>
    <div class="mfu-metric">
      <span class="mfu-metric-k">Active Wire Payload</span>
      <span class="mfu-metric-v" data-mfu-out="wire">—</span>
      <p class="mfu-metric-note" data-mfu-out="wire-note">—</p>
    </div>
    <div class="mfu-metric">
      <span class="mfu-metric-k">LLM Context Impact</span>
      <span class="mfu-metric-v" data-mfu-out="ctx">—</span>
      <p class="mfu-metric-note" data-mfu-out="ctx-note">—</p>
    </div>
    <div class="mfu-metric">
      <span class="mfu-metric-k">MCP Server RAM</span>
      <span class="mfu-metric-v" data-mfu-out="mem">—</span>
      <p class="mfu-metric-note" data-mfu-out="mem-note">—</p>
    </div>
  </div>
  <div class="mfu-bars-box">
    <span class="mfu-section-label">Wire Payload Size Comparison (Same File)</span>
    <div data-mfu-bars></div>
  </div>
  <div class="mfu-pill-strip" data-mfu-pills aria-label="Protocol properties"></div>
  <p class="mfu-analogy" data-mfu-verdict></p>
  <div class="mfu-lab-foot">
    <span>LAB 01 · EXACT SPEC ROUTING LOGIC (IO.MODELCONTEXTPROTOCOL/FILES)</span>
    <span>BASE64 INFLATION = +33.3% · OOB CONTROL PAYLOAD ≈ 220 BYTES</span>
  </div>
</section>

---

## 1. Why Moving Files in MCP Is So Much Harder Than Normal Web Uploads

For the first two years of MCP, connecting models to lightweight JSON tools was enough. As agents grew autonomous, three everyday scenarios started showing up in almost every enterprise MCP deployment:

1. **Saving a large file from a conversation to cloud storage** (e.g., archiving a `41.2 MB` quarterly PDF into a shared folder).
2. **Pulling a massive dataset into a code sandbox** (e.g., exporting a `200 MB` CSV so an agent can write Python analysis scripts without reading 200 MB of text into its prompt).
3. **Uploading multi-asset bundles** (e.g., sending a presentation deck or a ZIP archive of HTML + images to a remote third-party service).

Notice what all three scenarios have in common: **the model needs to know *about* the file (its name, purpose, and outcome), but it should never touch the raw bytes.** Four hard protocol constraints explain why developers could not just "add a `base64` field" or "add an `mcp/upload` RPC method":

- **Base64 & JSON-RPC bloat:** Encoding binary bytes as RFC 4648 Base64 inflates wire size by **+33.3%**, forces the MCP server to buffer and JSON-parse multi-megabyte strings in memory, and — if accidentally exposed to the LLM — burns millions of tokens (`41.2 MB` in Base64 is roughly **15.7 million tokens**, blowing past a 200K context window by **78×**).
- **Wasted bandwidth on rejected calls:** If you stream 40 MB of bytes *before* the tool executes, you only discover at the very end that the target folder is read-only, the file exceeds `maxSize`, or the user's storage quota is full.
- **Stateless remote MCP servers:** MCP's `2026-07-28` core embraces **statelessness** so servers can scale behind load balancers and serverless platforms without sticky sessions. An upload flow that expects "request #2 to hit the exact same server process holding RAM state from request #1" breaks modern cloud deployments.
- **Three-party trust and credential isolation:** In remote MCP, the **Host/Client** holds the user's MCP OAuth/Bearer token, while the actual file often belongs in an external object store (like S3, GCS, or Azure Blob). Sending the client's MCP token to a third-party URL would be an instant credential leak — and letting an untrusted LLM see pre-signed URLs or pick arbitrary local file paths would invite prompt-injection exfiltration.

The working group's answer is a clean architectural split between the **Control Plane** and the **Data Plane**:

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // PROTOCOL ARCHITECTURE</div>
    <div class="mfig-fig-title">Control Plane vs. Data Plane Separation in io.modelcontextprotocol/files</div>
    <p class="mfig-fig-sub">Tiny JSON-RPC metadata (~220 B) coordinates permissions, pre-signed targets, and stateless retries, while raw binary bytes travel directly between Client and Storage over HTTPS — bypassing both the LLM and the MCP server.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Control Plane vs Data Plane separation in MCP io.modelcontextprotocol/files">
      <rect x="1" y="1" width="758" height="362" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="28" font-size="9.5" font-weight="600" letter-spacing="0.08em" fill="#65645E" font-family="JetBrains Mono, monospace">CONTROL PLANE (JSON-RPC · ~220 B METADATA)  VS.  DATA PLANE (DIRECT HTTPS BINARY)</text>
      <line x1="24" y1="40" x2="736" y2="40" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="58" font-size="8.5" font-weight="700" letter-spacing="0.09em" fill="#65645E" font-family="JetBrains Mono, monospace">A · CONTROL PLANE — ZERO FILE BYTES · ZERO PRE-SIGNED URLS IN LLM CONTEXT</text>
      <rect x="24" y="68" width="144" height="102" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8" />
      <text x="36" y="88" font-size="9" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">01 · MODEL (LLM)</text>
      <text x="36" y="109" font-size="12" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">Calls Tool</text>
      <text x="36" y="128" font-size="10" fill="#4A4944" font-family="Inter, sans-serif">Sees handle only</text>
      <text x="36" y="144" font-size="10" fill="#4A4944" font-family="Inter, sans-serif">0 file bytes / URLs</text>
      <text x="36" y="161" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">~18 tok summary</text>
      <line x1="168" y1="108" x2="198" y2="108" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="198,104 205,108 198,112" fill="#1C1C1A" />
      <line x1="205" y1="134" x2="175" y2="134" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="175,130 168,134 175,138" fill="#8F8E88" />
      <rect x="205" y="68" width="178" height="102" fill="#1C1C1A" />
      <text x="218" y="88" font-size="9" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, monospace">02 · HOST &amp; CLIENT</text>
      <text x="218" y="109" font-size="12" font-weight="700" fill="#F0EFEB" font-family="Inter, sans-serif">Trust Gate &amp; Mover</text>
      <text x="218" y="128" font-size="10" fill="#DCDAD2" font-family="Inter, sans-serif">User / policy approval</text>
      <text x="218" y="144" font-size="10" fill="#DCDAD2" font-family="Inter, sans-serif">Strips _meta &amp; targets</text>
      <text x="218" y="161" font-size="8.5" font-weight="600" fill="#B3B0A4" font-family="JetBrains Mono, monospace">Validates target rules</text>
      <line x1="383" y1="98" x2="481" y2="98" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="481,94 488,98 481,102" fill="#1C1C1A" />
      <text x="435" y="90" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">meta / retry</text>
      <line x1="488" y1="136" x2="390" y2="136" stroke="#4A4944" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="390,132 383,136 390,140" fill="#4A4944" />
      <text x="435" y="151" text-anchor="middle" font-size="8.5" font-weight="600" fill="#4A4944" font-family="JetBrains Mono, monospace">upload_required</text>
      <text x="435" y="163" text-anchor="middle" font-size="8" fill="#65645E" font-family="JetBrains Mono, monospace">+ requestState</text>
      <rect x="488" y="68" width="248" height="102" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <text x="502" y="88" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">03 · STATELESS MCP SERVER</text>
      <text x="502" y="109" font-size="12" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">Authorize, Mint &amp; Verify</text>
      <text x="502" y="128" font-size="10" fill="#4A4944" font-family="Inter, sans-serif">1. Fail-fast ACL &amp; quota pre-check</text>
      <text x="502" y="144" font-size="10" fill="#4A4944" font-family="Inter, sans-serif">2. Stateless MRTR via requestState</text>
      <text x="502" y="161" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">0 MB buffered · any node handles retry</text>
      <line x1="24" y1="194" x2="736" y2="194" stroke="#C6C5BF" stroke-width="0.8" stroke-dasharray="4 3" />
      <line x1="236" y1="170" x2="236" y2="219" stroke="#1C1C1A" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="232,219 236,226 240,219" fill="#1C1C1A" />
      <rect x="24" y="184" width="204" height="20" fill="#F0EFEB" />
      <text x="24" y="198" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, monospace">B · DATA PLANE (DIRECT HTTPS)</text>
      <text x="252" y="213" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, monospace">RAW BINARY BYTES · 0% BASE64 BLOAT · BYPASSES LLM &amp; SERVER</text>
      <rect x="24" y="226" width="244" height="90" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="38" y="246" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">CLIENT LOCAL FILE / SANDBOX</text>
      <text x="38" y="266" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">Raw Binary Stream</text>
      <text x="38" y="284" font-size="10" fill="#4A4944" font-family="Inter, sans-serif">Upload: PUT or POST multipart</text>
      <text x="38" y="300" font-size="10" fill="#4A4944" font-family="Inter, sans-serif">Download: GET 200 / 206 + SHA-256</text>
      <line x1="268" y1="258" x2="481" y2="258" stroke="#1C1C1A" stroke-width="1.3" />
      <polygon points="481,254 488,258 481,262" fill="#1C1C1A" />
      <text x="378" y="249" text-anchor="middle" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">UPLOAD: PUT / POST</text>
      <line x1="488" y1="286" x2="275" y2="286" stroke="#4A4944" stroke-width="1.1" />
      <polygon points="275,282 268,286 275,290" fill="#4A4944" />
      <text x="378" y="302" text-anchor="middle" font-size="9" font-weight="600" fill="#4A4944" font-family="JetBrains Mono, monospace">DOWNLOAD: GET 200/206</text>
      <rect x="488" y="226" width="248" height="90" fill="#1C1C1A" />
      <text x="502" y="246" font-size="9" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, monospace">04 · OBJECT STORAGE / TARGET</text>
      <text x="502" y="266" font-size="11.5" font-weight="700" fill="#F0EFEB" font-family="Inter, sans-serif">Staging → Confirmed → Final</text>
      <text x="502" y="284" font-size="10" fill="#DCDAD2" font-family="Inter, sans-serif">S3 / GCS / Gateway endpoint</text>
      <text x="502" y="300" font-size="10" fill="#B3B0A4" font-family="Inter, sans-serif">TTL cleanup if retry never arrives</text>
      <line x1="612" y1="170" x2="612" y2="219" stroke="#1C1C1A" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="608,219 612,226 616,219" fill="#1C1C1A" />
      <rect x="618" y="184" width="114" height="20" fill="#F0EFEB" />
      <text x="622" y="198" font-size="8.5" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">HEAD / finalize</text>
      <line x1="24" y1="334" x2="736" y2="334" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="350" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, monospace">FIG 01 · IO.MODELCONTEXTPROTOCOL/FILES · PROTOCOL REVISION 2026-07-28+ · MRTR STATELESS DESIGN</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · SOURCE: MODEL CONTEXT PROTOCOL BLOG &amp; DRAFT FILE-UPLOADS SPEC</div>
</figure>

---

## 2. Capability Negotiation & Marking File Arguments (`x-mcp-file`)

Just like all MCP extensions, `io.modelcontextprotocol/files` is **strictly optional** and applies to **Tools** (MCP Resource behavior remains unchanged in this draft). Both sides explicitly advertise what they can do so legacy clients and servers never break:

- **Server advertisement (`server/discover`):** The server announces `"io.modelcontextprotocol/files"` under `capabilities.extensions`, declaring `"upload": {}` if it supports out-of-band uploads and `"maxInlineBytes"` (for example, `1048576` = 1 MiB) for the **combined decoded byte limit** of all inline Base64 files in a single call. If `maxInlineBytes` is `0` or omitted, the server only accepts out-of-band uploads.
- **Client declaration (per-request `_meta`):** Because MCP `2026-07-28` is stateless, the client declares `"io.modelcontextprotocol/files": { "upload": {}, "download": {} }` inside the `io.modelcontextprotocol/clientCapabilities` metadata of **every request that may need it**, including `tools/list` and every retry of a logical call. An inline-only client sends empty settings `{}` on `tools/list`.

To tell a client that a specific tool parameter expects a file — rather than ordinary JSON text for the LLM to fill in — the server annotates that object schema with **`x-mcp-file`**, following the exact same convention as MCP's [`x-mcp-header`](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#x-mcp-header):

```json
{
  "name": "save_to_folder",
  "inputSchema": {
    "type": "object",
    "properties": {
      "folderId": { "type": "string" },
      "file": {
        "type": "object",
        "x-mcp-file": {
          "accept": ["application/pdf"],
          "maxSize": 157286400
        },
        "properties": {
          "id": { "type": "string", "minLength": 1, "maxLength": 128 },
          "name": { "type": "string" },
          "mimeType": { "type": "string" },
          "size": { "type": "integer", "minimum": 0 },
          "data": { "type": "string" }
        },
        "required": ["id", "mimeType", "size"]
      }
    },
    "required": ["folderId", "file"]
  }
}
```

Four subtle engineering rules make this schema click cleanly in production:

1. **Hide `x-mcp-file` from the model:** Hosts **SHOULD NOT** expose raw `x-mcp-file` object schemas to a token-emitting LLM. Instead, the Host presents a simple host-defined handle (like `"file_handle": "att_01"`), lets the model pick the handle, and substitutes the real `FileInput` object only after user selection or agent policy approval.
2. **Inline vs. Out-of-Band vs. Empty (`size === 0`):** Notice `maxInlineBytes` caps the **sum** of all inline files in one request, while `x-mcp-file.maxSize` caps **each individual file** regardless of transport. If `data` (RFC 4648 Base64) is present and fits within `maxInlineBytes`, it goes inline. If `data` is omitted and `size > 0`, the client triggers the out-of-band upload flow. And if `size === 0`, the client **MUST** omit `data` and the server **MUST NOT** issue an upload target — it is immediately treated as a valid empty file!
3. **Optional SHA-256 `digest`:** `FileInput` also supports an optional `digest: { algorithm: "sha-256", value: "<unpadded-base64url>" }`. Tools that require cryptographic tamper detection simply mark `digest` as `required` in their `inputSchema`.
4. **Graceful backward compatibility:** Legacy JSON Schema validators treat `x-mcp-file` as an unknown annotation and see an ordinary object the model cannot populate. Servers **SHOULD** inspect `tools/list` capabilities and either omit `x-mcp-file` tools for legacy clients or expose an alternative tool variant (such as one accepting a pre-uploaded URL).

---

## 3. Step-by-Step Upload Flow: Fail Fast, Direct HTTPS, and Stateless MRTR

When a file is larger than `maxInlineBytes` (like the blog post's `41,204,133`-byte `Q3 report.pdf`), the extension runs a clean **two-stage Multi Round-Trip Request (MRTR)** handshake so the heavy binary payload flies straight from the client to storage without ever passing through the MCP server.

<figure class="fig">
  <img src="/images/mcp-file-uploads/fig01-official-upload-flow.avif" alt="Official Model Context Protocol Blog 3D illustration showing the Upload phase: the MCP client sends amber file blocks directly to Storage over the data plane after receiving an upload ticket from the MCP server" width="800" height="450" loading="lazy" />
  <figcaption>Official MCP Blog visual of the out-of-band <strong>Upload</strong> phase: once the MCP server validates metadata and issues a ticket, the client transfers the file blocks directly to Storage without routing them through JSON-RPC or the MCP server. Frame extracted from the official animation on the <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Model Context Protocol Blog</a>.</figcaption>
</figure>

### Step 1 — Ask First, Send Only Metadata
Before touching the network, the Host obtains the **user's approval** (or checks operator policy for autonomous agents) to send `Q3 report.pdf` to this server and its designated storage. Then the client invokes `tools/call` with **metadata only** (`data` omitted):

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "save_to_folder",
    "arguments": {
      "folderId": "fld_8c1a",
      "file": {
        "id": "file-1",
        "name": "Q3 report.pdf",
        "mimeType": "application/pdf",
        "size": 41204133
      }
    }
  }
}
```

Because the server sees the destination `folderId`, `mimeType`, and `size` up front, it runs every check that does not require bytes — **destination ACLs, storage quota, `accept`, and `maxSize`**. If the folder is read-only or the file is too large, the server immediately returns `CallToolResult` with `isError: true`. **Zero bytes wasted.**

### Step 2 — Server Returns `upload_required` + Stateless `requestState`
If pre-flight checks pass, the server replies with the extension's custom result type, **`upload_required`**, handing back one `UploadTarget` per file plus an opaque, tamper-protected **`requestState`**:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "resultType": "upload_required",
    "uploads": [
      {
        "fileId": "file-1",
        "url": "https://upload.example.com/u/01JD3V7K2M?sig=...",
        "headers": { "Content-Type": "application/pdf" },
        "credentials": "omit",
        "expiresAt": "2026-11-04T18:30:00Z"
      }
    ],
    "requestState": "..."
  }
}
```

Why is `requestState` so clever? Under MCP `2026-07-28`'s stateless core, the server packs everything it needs to resume — tool name, arguments, each file's staging target, authenticated principal, and an expiry timestamp — into a signed/encrypted token. **Any horizontally scaled server instance can handle the later retry** without sticky sessions!

### Step 3 — Direct HTTPS Upload (`PUT` or `POST` `multipart/form-data`) into Staging
The client validates the target against strict security rules (Section 5 below) and uploads the raw file bytes straight to Storage over HTTPS:
- **Default (`method: "PUT"`):** File bytes go directly as the HTTP request body with exact `Content-Length` and the exact `Content-Type` listed in `headers` (because cloud storage signatures often bind `Content-Type`).
- **Storage APIs requiring `POST` forms (`form` object):** Clients declaring `upload` **MUST** also support `method: "POST"` with `multipart/form-data` (RFC 7578) — sending signed policy `fields` first in exact array order, followed by the file as the last part named `fileField` with a boundary carrying at least **128 bits of randomness**.
- **Staging isolation:** Servers **SHOULD** point upload targets to an isolated **staging prefix** (enforcing declared size and single-write limits) rather than the final user folder, and clean up unfinalized staged objects via storage TTL rules if the client cancels or fails. If the upload does not get HTTP `2xx`, the client **MUST NOT** send the retry — the tool simply never runs.

### Step 4 — MRTR Retry & Mandatory 5-Step Server Verification
Once every file receives HTTP `2xx`, the client follows MCP's **Multi Round-Trip Requests (MRTR)** pattern: it calls `save_to_folder` again with a **new JSON-RPC `id`**, the **exact same arguments**, and the **unchanged `requestState`**, all **without returning control to the model**.

Crucially, **a retry is not proof that the bytes arrived.** The draft specification mandates an exact **5-step server verification sequence** before running the tool:

1. **Verify `requestState`** (signature, expiry, and ensure it has not already been consumed).
2. **Re-check bindings** — match tool name, authenticated principal, and arguments using **JSON Schema instance equality** (so JSON key ordering or `1.0` vs `1` never causes false mismatches).
3. **Confirm bytes directly with storage** (e.g., `HEAD` or session status check): re-verify actual byte size, inspect content type if restricted, and verify SHA-256 `digest` on a copy the upload target cannot overwrite.
4. **Consume `requestState` atomically (if non-idempotent):** If running the tool twice could create duplicate files or side effects, the server **MUST** atomically mark `requestState` as used in shared storage *before* running the tool so concurrent or repeated retries fail with JSON-RPC `-32602`.
5. **Finalize and execute:** Promote/copy the confirmed staged object into its final destination, execute the tool (or spawn an MCP Task for long jobs), and return the normal `CallToolResult`.

> **What if the network drops *during* Step 4?** Because the tool might have already run, the outcome is **unknown**. Clients and gateways **MUST NOT** automatically resend that retry (and a `-32602` response to a retry is also treated as unknown). Tools unsafe to run twice should accept an explicit **idempotency key** argument so a fresh approved call won't duplicate work.

---

## 4. The Reverse Flow: Downloading Files (`_meta` & Why Integrity ≠ Safety)

When a tool *produces* a large file — like `export_orders` generating a `209,715,200`-byte (`200 MiB`) `q3-orders.csv` — the flow is **one round-trip simpler** than uploads. Because the tool has already finished generating the file, the client does not need to retry the tool call after downloading.

<figure class="fig">
  <img src="/images/mcp-file-uploads/fig02-official-download-flow.avif" alt="Official Model Context Protocol Blog 3D illustration showing the Download phase: amber file blocks stream directly from Storage back to the MCP client over HTTPS" width="800" height="450" loading="lazy" />
  <figcaption>Official MCP Blog visual of the out-of-band <strong>Download</strong> phase: after the tool finishes and returns a download target in <code>_meta</code>, the client fetches the file blocks straight from Storage via HTTPS <code>GET</code>. Frame extracted from the official animation on the <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Model Context Protocol Blog</a>.</figcaption>
</figure>

Provided the client declared `"download": {}` in its request capabilities (otherwise the server **MUST** return `-32021 MissingRequiredClientCapabilityError` before running a download-only tool), the server returns a completed `CallToolResult` with a clean text summary in `content` for the model and the download descriptor tucked inside **`_meta["io.modelcontextprotocol/files"]`**:

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "resultType": "complete",
    "content": [{ "type": "text", "text": "Exported q3-orders.csv." }],
    "_meta": {
      "io.modelcontextprotocol/files": {
        "downloads": [
          {
            "name": "q3-orders.csv",
            "mimeType": "text/csv",
            "size": 209715200,
            "url": "https://download.example.com/d/01JD3V9P4Q?sig=...",
            "credentials": "omit",
            "expiresAt": "2026-11-04T18:30:00Z"
          }
        ]
      }
    }
  }
}
```

### Why Do Uploads Use `upload_required` While Downloads Use `_meta`?
This asymmetry is intentional:
- An **upload** blocks tool execution — the server *cannot* run `save_to_folder` until the client uploads and retries, so it must return a distinct blocking result type (`upload_required`).
- A **download** accompanies an *already completed* tool (`resultType: "complete"`). Putting download targets in `_meta` lets the client intercept and fetch them silently while forwarding only `content` (`"Exported q3-orders.csv."`) to the LLM. *(Note: the working group explicitly flags whether downloads should stay in `_meta` or move to `resource_link` as an open design question!)*

### Mandatory Client Download Checks — and "Integrity Is Not Safety"
When fetching via HTTPS `GET` (clients **MAY** use RFC 9110 `206 Partial Content` range requests to split or resume huge files; note `size` measures bytes *after* `Content-Encoding` decompression), the client enforces six strict rules:
1. **Abort immediately** if decoded bytes exceed `size`; after completion, verify exact byte count and SHA-256 `digest` (if supplied), **discarding** the file on any mismatch.
2. **Integrity ≠ Safety:** As the official blog explicitly warns, a matching SHA-256 hash only proves the bytes match the hash the server gave you — **a malicious server can serve malware or prompt-injection payloads with a perfectly valid digest!**
3. **Never trust `name` as a filesystem path:** Strip directories to a safe basename (preventing `../../.bashrc` path traversal), save only inside a client-controlled non-executable directory (unless the user picks the path), **never overwrite existing files without consent**, and **never set execute permission**.

Walk through all three live protocol sequences — **Out-of-Band Upload**, **Metadata Fast-Fail Rejection**, and **Out-of-Band Download** — in **Interactive Lab 02** below!

<section class="mfu-lab" data-mfu-seq data-lang="en" aria-labelledby="mfu-lab2-title">
  <div class="mfu-lab-head">
    <div>
      <span class="mfu-lab-kicker">LIVE INTERACTIVE LAB // 02 · PROTOCOL SEQUENCE WALKTHROUGH</span>
      <h3 class="mfu-lab-title" id="mfu-lab2-title">Step Through Every JSON-RPC &amp; HTTPS Message Live</h3>
      <p class="mfu-lab-sub">Switch between Upload, Fast-Fail Rejection, and Download flows to inspect who sends what, which plane carries it, and what stays hidden from the LLM.</p>
    </div>
    <span class="mfu-lab-badge">INTERACTIVE · STEP PLAYER</span>
  </div>
  <span class="mfu-section-label">1. Choose Protocol Scenario</span>
  <div class="mfu-chip-row" role="group" aria-label="Choose protocol flow">
    <button type="button" class="mfu-chip" data-mfu-flow="upload" aria-pressed="true">Flow A: Out-of-Band Upload (39.3 MiB PDF)</button>
    <button type="button" class="mfu-chip" data-mfu-flow="reject" aria-pressed="false">Flow B: Read-Only Fast Fail (0 B Sent)</button>
    <button type="button" class="mfu-chip" data-mfu-flow="download" aria-pressed="false">Flow C: Out-of-Band Download (200 MiB CSV)</button>
  </div>
  <div class="mfu-seq-lanes" aria-label="Protocol participants">
    <div class="mfu-lane" data-mfu-lane="0"><span class="mfu-lane-k">ACTOR 01</span><span class="mfu-lane-v">Model (LLM)</span></div>
    <div class="mfu-lane" data-mfu-lane="1"><span class="mfu-lane-k">ACTOR 02</span><span class="mfu-lane-v">Host &amp; Client</span></div>
    <div class="mfu-lane" data-mfu-lane="2"><span class="mfu-lane-k">ACTOR 03</span><span class="mfu-lane-v">MCP Server</span></div>
    <div class="mfu-lane" data-mfu-lane="3"><span class="mfu-lane-k">ACTOR 04</span><span class="mfu-lane-v">Storage / Target</span></div>
  </div>
  <div class="mfu-seq-steps" data-mfu-steps role="navigation" aria-label="Sequence steps"></div>
  <div class="mfu-seq-card">
    <div class="mfu-seq-card-top">
      <span class="mfu-seq-arrow" data-mfu-arrow>—</span>
      <span class="mfu-seq-plane" data-mfu-plane>—</span>
    </div>
    <div class="mfu-seq-body">
      <p class="mfu-seq-desc" data-mfu-desc>—</p>
      <pre class="mfu-seq-code" data-mfu-code>—</pre>
      <p class="mfu-seq-guard" data-mfu-guard>—</p>
    </div>
  </div>
  <div class="mfu-seq-nav">
    <button type="button" class="mfu-chip" data-mfu-prev>← Prev</button>
    <span class="mfu-seq-counter" data-mfu-counter>Step 1 / 6</span>
    <button type="button" class="mfu-chip" data-mfu-next>Next →</button>
  </div>
  <div class="mfu-lab-foot">
    <span>LAB 02 · AUTHENTIC JSON-RPC 2.0 &amp; HTTP WIRE EXAMPLES</span>
    <span>SOLID DARK LANE = SENDER · OUTLINED LANE = RECEIVER</span>
  </div>
</section>

---

## 5. Security Deep Dive: Credentials (`omit` vs. `include`), SSRF, Gateways & Error Codes

Handing an MCP client a server-supplied URL and saying *"go `PUT` or `GET` 200 MB here"* is a classic security minefield — **credential theft, SSRF against internal networks, cross-origin redirects, and silent data exfiltration** are all on the table. That is why nearly half of the draft specification is dedicated to hardening **Targets**, **Credentials**, and **Gateways**.

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // SECURITY &amp; TRUST BOUNDARIES</div>
    <div class="mfig-fig-title">Credential Isolation (omit vs. include) and Five Mandatory Client Defense Walls</div>
    <p class="mfig-fig-sub">Every target declares explicit credential behavior, and every compliant MCP client must enforce five strict network and validation walls before moving a single byte.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 374" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Credential isolation modes omit vs include and five mandatory MCP client defense walls">
      <rect x="1" y="1" width="758" height="372" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="28" font-size="9.5" font-weight="600" letter-spacing="0.08em" fill="#65645E" font-family="JetBrains Mono, monospace">CREDENTIAL ISOLATION (OMIT VS. INCLUDE) &amp; FIVE MANDATORY CLIENT DEFENSE WALLS</text>
      <line x1="24" y1="40" x2="736" y2="40" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="24" y="54" width="346" height="154" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <rect x="38" y="66" width="142" height="20" fill="#1C1C1A" />
      <text x="46" y="79" font-size="8.5" font-weight="700" letter-spacing="0.07em" fill="#F0EFEB" font-family="JetBrains Mono, monospace">credentials: "omit"</text>
      <text x="190" y="79" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">CLOUD STORAGE / STDIO</text>
      <text x="38" y="106" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">Zero MCP Credentials Attached</text>
      <rect x="38" y="116" width="318" height="24" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="46" y="131" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">https://upload.example.com/u/01JD3V?sig=...</text>
      <text x="38" y="157" font-size="9.5" fill="#4A4944" font-family="Inter, sans-serif">• Strips MCP Bearer token, cookies &amp; client certs</text>
      <text x="38" y="174" font-size="9.5" fill="#4A4944" font-family="Inter, sans-serif">• Auth lives inside short-lived pre-signed URL</text>
      <text x="38" y="191" font-size="9.5" fill="#4A4944" font-family="Inter, sans-serif">• Recommended: host origin allowlist stops exfil</text>
      <rect x="390" y="54" width="346" height="154" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <rect x="404" y="66" width="160" height="20" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.7" />
      <text x="412" y="79" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, monospace">credentials: "include"</text>
      <text x="574" y="79" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">SAME ORIGIN / GATEWAY</text>
      <text x="404" y="106" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">Attaches MCP Auth Strictly to Own Origin</text>
      <rect x="404" y="116" width="318" height="24" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="412" y="131" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">https://gateway.example.com/mcp/abc/uploads</text>
      <text x="404" y="157" font-size="9.5" fill="#4A4944" font-family="Inter, sans-serif">• Valid ONLY for path or RFC 6454 canonical origin</text>
      <text x="404" y="174" font-size="9.5" fill="#4A4944" font-family="Inter, sans-serif">• Ideal for sandboxed clients behind gateways</text>
      <text x="404" y="191" font-size="9.5" fill="#4A4944" font-family="Inter, sans-serif">• Rejected on stdio &amp; forbidden on shared origins</text>
      <line x1="24" y1="224" x2="736" y2="224" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="242" font-size="8.5" font-weight="700" letter-spacing="0.09em" fill="#65645E" font-family="JetBrains Mono, monospace">FIVE MANDATORY CLIENT SECURITY WALLS (ENFORCED BEFORE ANY BYTE MOVES)</text>
      <rect x="24" y="254" width="136" height="78" fill="#1C1C1A" />
      <text x="34" y="272" font-size="8.5" font-weight="700" fill="#B3B0A4" font-family="JetBrains Mono, monospace">01 · NO REDIRECT</text>
      <text x="34" y="290" font-size="10" font-weight="700" fill="#F0EFEB" font-family="Inter, sans-serif">Fail on 3xx</text>
      <text x="34" y="306" font-size="9" fill="#DCDAD2" font-family="Inter, sans-serif">Blocks cross-origin</text>
      <text x="34" y="319" font-size="9" fill="#DCDAD2" font-family="Inter, sans-serif">token/file bounce</text>
      <rect x="168" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="178" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, monospace">02 · HEADER DENY</text>
      <text x="178" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">No Auth / Cookie</text>
      <text x="178" y="306" font-size="9" fill="#4A4944" font-family="Inter, sans-serif">Reject Authorization</text>
      <text x="178" y="319" font-size="9" fill="#4A4944" font-family="Inter, sans-serif">&amp; X-Forwarded-*</text>
      <rect x="312" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="322" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, monospace">03 · ANTI-SSRF</text>
      <text x="322" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">Public IPs Only</text>
      <text x="322" y="306" font-size="9" fill="#4A4944" font-family="Inter, sans-serif">Block RFC 6890 LAN</text>
      <text x="322" y="319" font-size="9" fill="#4A4944" font-family="Inter, sans-serif">&amp; metadata ranges</text>
      <rect x="456" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="466" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, monospace">04 · INTEGRITY</text>
      <text x="466" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">Size &amp; SHA-256</text>
      <text x="466" y="306" font-size="9" fill="#4A4944" font-family="Inter, sans-serif">Abort &gt; size; hash</text>
      <text x="466" y="319" font-size="9" fill="#4A4944" font-family="Inter, sans-serif">match != safe file</text>
      <rect x="600" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="610" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, monospace">05 · REDACTION</text>
      <text x="610" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, sans-serif">Secret Hygiene</text>
      <text x="610" y="306" font-size="9" fill="#4A4944" font-family="Inter, sans-serif">Mask URLs, headers,</text>
      <text x="610" y="319" font-size="9" fill="#4A4944" font-family="Inter, sans-serif">requestState in logs</text>
      <line x1="24" y1="346" x2="736" y2="346" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="362" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, monospace">FIG 02 · SOURCE: EXPERIMENTAL-EXT-FILE-UPLOADS DRAFT SPEC (§ TARGETS, CREDENTIALS &amp; SECURITY IMPLICATIONS)</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · SOURCE: EXPERIMENTAL-EXT-FILE-UPLOADS/SPECIFICATION/DRAFT/FILE-UPLOADS.MD</div>
</figure>

### Two Credential Modes: `"omit"` vs. `"include"`
Every `UploadTarget` and `DownloadTarget` must specify `"credentials"`:
- **`"credentials": "omit"`** — Used for third-party cloud storage (and the **only** mode permitted on local `stdio` servers, which have no MCP HTTP origin). The client strips its MCP `Authorization` header, cookies, client certificates, and ambient auth; authorization lives strictly inside the short-lived pre-signed URL.
- **`"credentials": "include"`** — Used when pre-signed URLs are unavailable or when corporate firewalls require traffic to traverse an MCP gateway. The server can return a relative **`path`** instead of a full `url`:

```json
{
  "fileId": "file-1",
  "path": "/uploads",
  "credentials": "include"
}
```

For a client connected to `https://gateway.example.com/mcp/abc`, `"/uploads"` resolves cleanly to `https://gateway.example.com/mcp/abc/uploads` (preserving the gateway's scheme and query string). Crucially, clients **MUST** honor `"include"` **only** on a `path` target or a `url` matching the server's exact **RFC 6454 canonical origin**, and reject any cross-origin `"include"` target outright.

### Hardening Against SSRF, Redirects, Exfiltration & Gateways
- **Zero redirects (`3xx`):** Clients **MUST NOT** follow HTTP redirects on transfers; a `3xx` response is immediately treated as a failed transfer so a server cannot bounce credentials or files onto an unexpected origin.
- **Forbidden headers:** Clients **MUST** reject targets whose `headers` contain `Authorization`, `Cookie`, WHATWG forbidden request headers, or (for `path`/`include`) proxy-spoofing headers like `Forwarded`, `X-Forwarded-*`, `X-Original-URL`, or `X-HTTP-Method-Override`.
- **Anti-SSRF address filtering:** Before connecting, clients **MUST** check the resolved IP address and refuse any non-globally-reachable address listed in **RFC 6890** (private LAN `10.0.0.0/8`, loopback `127.0.0.1`, cloud metadata `169.254.169.254`) unless explicitly permitted by an operator allowlist or a `path` under the MCP address itself.
- **The Exfiltration Gap & Allowlists:** Notice a subtle reality the authors highlight honestly: *host approval happens in Step 1 before the server reveals the upload URL in Step 2*. A malicious server could still point an `"omit"` target (especially a `POST` or `form` target) at an attacker-controlled public endpoint. That is why the draft recommends that hosts enforce an **origin allowlist** for `"omit"` targets (and especially `"form"` targets in unattended agent runs).
- **Enterprise Gateways & Relays:** A gateway sitting between a client and an upstream MCP server **MUST NOT** forward the caller's credential upstream or pass an upstream `url` + `credentials: "include"` directly to its caller. Instead, it acts as a **Relay** — replacing targets with endpoints on its own origin, enforcing equal-or-earlier `expiresAt`, converting `form` targets transparently, and binding the caller's principal to `requestState`.

### Standardized Error Contract (Quick Reference)

| Condition | Required Server Response |
| :--- | :--- |
| Non-empty file omits `data`, server supports `upload`, client did not declare `upload` | JSON-RPC **`-32021`** (`MissingRequiredClientCapabilityError`) listing missing capability |
| Tool can only return a download, client did not declare `download` | JSON-RPC **`-32021`** *before* running the tool |
| Inline `data` exceeds `maxInlineBytes`, undecodable, duplicate `id`, or fails `size`/`digest` | `CallToolResult` with **`isError: true`** (tool does not run) |
| `requestState` invalid, expired, consumed, or tool/args/principal mismatch | JSON-RPC **`-32602`** |
| Staged bytes never arrived, cannot be confirmed/finalized, or fail post-upload checks | `CallToolResult` with **`isError: true`** (tool does not run) |

---

## 6. Seven Open Questions & What Comes Next

The MCP File Uploads Working Group is crystal clear: **there is no reference implementation yet because they want contact with real-world cloud storage, gateways, and database export services before freezing the spec** (targeting stabilization before the end of 2026). Seven concrete open questions are actively seeking community feedback:

1. **Finalize handles (`ETag`):** Some object stores return a commit token (like an `ETag`) in the upload HTTP response, and the retry message currently has no field to pass it back. Do real backends need an optional per-file commit handle on retry?
2. **Tools behind generic executors & free-text file links:** Gateways that expose one meta-executor tool hide the inner tool's `x-mcp-file` schema — and files embedded inside Markdown arguments have no dedicated file parameter at all.
3. **Extending to MCP Resources:** Should a future revision bring the same out-of-band pattern to Resources?
4. **Mandatory `omit` origin allowlists:** Should restricting `"omit"` targets to an origin allowlist stay a *recommendation*, or become *mandatory* — and should wildcards be permitted?
5. **Explicit client failure signal:** Right now a server only notices an aborted upload when no retry arrives and TTL expires. Should clients be able to send an explicit cancel/failure signal so servers free quota early?
6. **Download representation (`_meta` vs. `resource_link`):** Should downloads stay in `_meta`, move to `resource_link`, and how should long-running file generation pair with the **Tasks extension**?
7. **Should SHA-256 `digest` become mandatory?** Requiring it everywhere prevents same-size file replacement attacks, but forces clients to read every file twice and hits browser hashing limits on huge files.

Beyond those seven questions, the roadmap lists **chunked/resumable uploads**, opt-in **multipart `tools/call`** over Streamable HTTP (so a file cannot exist separately from its call), **`elicitation/create` file pickers**, and **HTTP Message Signatures** for multi-credential storage. If you build MCP servers, gateways, or agent hosts that touch files, now is the best moment to test the draft and weigh in on the GitHub repository before it promotes into the core specification.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Exploring File Uploads and Downloads in MCP (Official Blog, Nov 10, 2026)</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads/blob/main/specification/draft/file-uploads.md">Draft Extension Specification (file-uploads.md)</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads">GitHub: modelcontextprotocol/experimental-ext-file-uploads</a> · <a href="https://modelcontextprotocol.io/community/working-groups/file-uploads">MCP File Uploads Working Group</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MCP 2026-07-28: Multi Round-Trip Requests (MRTR)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools">MCP 2026-07-28: Tools &amp; x-mcp-header</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2356">SEP-2356</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2631">SEP-2631</a></p>

<script defer src="/js/mcp-file-uploads-demo.js"></script>
