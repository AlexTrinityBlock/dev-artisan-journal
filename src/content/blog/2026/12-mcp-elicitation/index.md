---
title: "MCP Elicitation: Standardized User Confirmation, Form/URL Modes, and Stateless MRTR Flows"
description: "A deep dive into Model Context Protocol (MCP) Elicitation: Form Mode with restricted requestedSchema, URL Mode for out-of-band secrets and OAuth, accept/decline/cancel semantics, normative security rules, and the 2026-07-28 stateless MRTR architecture."
pubDate: 2026-12-04T00:35:37+01:00
category: "AI Engineering"
tags: ["MCP", "Elicitation", "JSON-RPC", "MRTR", "AI Agents", "Security"]
keywords: ["MCP Elicitation", "Model Context Protocol", "JSON-RPC", "MRTR", "Human-in-the-Loop", "OAuth Out-of-Band", "Agentic AI", "AI Security", "AI Engineer", "Protocol Engineering"]
featured: false
author: "Alex Trinity"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover featuring the official MCP icon, the 2026-07-28 Elicitation specification preview, Form Mode, URL Mode, and MRTR InputRequiredResult"
---

When an AI agent invokes an external tool over the Model Context Protocol (MCP), the server often discovers mid-execution that it needs something only the human user can supply: confirmation before a destructive action, a missing parameter that the LLM shouldn't hallucinate, or an API key that must never enter the model's context window. **MCP Elicitation** is the standardized protocol mechanism that lets an MCP server pause a tool call and request structured input or out-of-band confirmation from the user **through the client**, keeping the client in full control of the UI, consent, and data-sharing boundaries.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — Model Context Protocol (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr" target="_blank" rel="noopener noreferrer">Multi Round-Trip Requests (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/docs/concepts/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — MCP Documentation</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/" target="_blank" rel="noopener noreferrer">The 2026-07-28 Specification</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol" target="_blank" rel="noopener noreferrer">modelcontextprotocol/modelcontextprotocol</a></p>

<figure class="mfig-frame">
<img src="/images/mcp-elicitation/fig01-official-spec-page.avif" alt="Official Model Context Protocol 2026-07-28 Elicitation specification page detailing Form Mode, URL Mode, and MRTR flows" loading="eager" />
<figcaption>FIG 01 // The official Model Context Protocol 2026-07-28 Elicitation specification (<a href="https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation" target="_blank" rel="noopener noreferrer">modelcontextprotocol.io</a>).</figcaption>
</figure>

## 1. Why Elicitation Exists

Before Elicitation was standardized, an MCP server encountering missing parameters, ambiguous choices, or high-risk side effects faced three poor options:

1. **Fail the call outright** and return an ad-hoc error string hoping the LLM would ask the user and retry.
2. **Let the LLM guess** missing fields, risking silent misconfiguration or unintended mutations.
3. **Build bespoke out-of-band workarounds** (custom webhooks, side-channel prompts, or server-rendered popups) that broke client UX consistency and bypassed host security controls.

Elicitation solves this by giving servers a first-class, nested interaction primitive inside another MCP feature (most commonly `tools/call`). Crucially, the **MCP client remains the sole intermediary** between the server and the human: the client decides how to render the prompt, clearly attributes which server is asking, enforces schema validation, and lets the user accept, decline, or cancel without leaking control.

The protocol splits elicitation into two complementary modes:

- **Form mode (`"form"`):** In-band structured data collection validated against a restricted JSON Schema (`requestedSchema`). The submitted values are returned to the server through the client.
- **URL mode (`"url"`):** Out-of-band interaction via URL navigation in an isolated browser or secure user agent. Any sensitive data entered on that page (passwords, API keys, payment details, third-party OAuth tokens) is **never** exposed to the MCP client or the LLM.

## 2. Protocol Evolution: `2025-06-18` → `2025-11-25` → `2026-07-28`

Elicitation has undergone two major architectural upgrades since its debut. While many existing tutorials and SDK examples still reference the `2025-11-25` stateful session model, the **`2026-07-28`** specification (the latest revision) replaces server-initiated requests with **Multi Round-Trip Requests (MRTR)** so that elicitation works seamlessly across stateless, horizontally scaled HTTP deployments.

| Aspect | `2025-06-18` | `2025-11-25` | `2026-07-28` (Latest) |
| :--- | :--- | :--- | :--- |
| **Supported Modes** | Form mode only (`mode` field did not exist) | Added **URL mode** (`mode: "url"`) + titled enums (`oneOf`/`anyOf`) | Both Form mode and URL mode |
| **Capabilities Location** | `initialize` request `capabilities.elicitation: {}` | `initialize` request `capabilities.elicitation: { form: {}, url: {} }` (empty `{}` = form only) | Per-request `_meta["io.modelcontextprotocol/clientCapabilities"].elicitation: { form: {}, url: {} }` (stateless core removed `initialize`) |
| **Transport / Flow** | Server-initiated JSON-RPC request (`elicitation/create`) over stateful session | Server-initiated request (`elicitation/create`) + `URLElicitationRequiredError` (`-32042`) + `notifications/elicitation/complete` | **Multi Round-Trip Requests (MRTR)**: Server returns `InputRequiredResult` (`resultType: "input_required"`, `inputRequests`, `requestState`); client retries original request with `inputResponses` |
| **URL Mode Correlation** | N/A | `elicitationId` (UUID) + optional `notifications/elicitation/complete` | Removed `elicitationId` & `notifications/elicitation/complete`; server encodes correlation in opaque `requestState` and checks completion when client retries |

<figure class="mfig-frame">
<img src="/images/mcp-elicitation/elicitation-mrtr-flow.svg" alt="Monochrome protocol flow diagram of MCP Elicitation 2026-07-28 Stateless MRTR showing Form Mode in-band and URL Mode out-of-band round trips" loading="lazy" />
<figcaption>FIG 02 // MCP Elicitation 2026-07-28 Stateless MRTR protocol flow: the server suspends execution with <code>InputRequiredResult</code> and opaque <code>requestState</code>, and the client resumes by retrying the original request with <code>inputResponses</code>.</figcaption>
</figure>

In the `2026-07-28` MRTR pattern, the server never opens a reverse server-to-client RPC channel. Instead:

1. The client sends a self-contained request (e.g., `tools/call`) declaring its capabilities in `_meta`.
2. If the server needs user input, it responds with an `InputRequiredResult` (`resultType: "input_required"`) containing `inputRequests` (an array of `elicitation/create` payloads) and an opaque `requestState` token.
3. The client renders the form or opens the URL for the user, collects the `action` (`accept`, `decline`, or `cancel`) and optional `content`, and **retries the original request** carrying `requestState` and `inputResponses`.

## 3. Interactive Protocol & Schema Explorer

Use the interactive explorer below to inspect live JSON-RPC payloads across Form Mode, URL Mode, capability negotiation, and the `2026-07-28` MRTR vs. `2025-11-25` stateful flows, or test how `requestedSchema` validates user inputs.

<div id="mcpe-demo" data-locale="en"></div>
<script defer src="/js/mcp-elicitation-demo.js"></script>

## 4. Capability Negotiation

Because not every MCP host supports interactive forms or browser handoffs, clients must explicitly advertise which elicitation modes they implement. Servers **MUST NOT** issue elicitation requests for modes the client has not declared.

### `2026-07-28` Stateless Per-Request `_meta`

With `initialize` removed from the stateless core in `2026-07-28`, clients attach capabilities on each request under `_meta["io.modelcontextprotocol/clientCapabilities"]`:

```json
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "elicitation": {
        "form": {},
        "url": {}
      }
    }
  }
}
```

For backwards compatibility, declaring `"elicitation": {}` is equivalent to `{ "form": {} }`. Clients that declare `elicitation` **MUST** support at least one mode (`form` or `url`).

### `2025-11-25` Stateful `initialize` Handshake

In stateful `2025-11-25` deployments, capabilities are negotiated once during session startup in the `initialize` request:

```json
{
  "capabilities": {
    "elicitation": {
      "form": {},
      "url": {}
    }
  }
}
```

<figure class="mfig-frame">
<img src="/images/mcp-elicitation/fig02-stateless-topology.avif" alt="Official MCP topology diagram comparing 2025-11-25 sticky-route stateful sessions with 2026-07-28 stateless any-instance routing" loading="lazy" />
<figcaption>FIG 03 // Why capability negotiation moved to per-request <code>_meta</code>: comparing <code>2025-11-25</code> sticky-session routing with <code>2026-07-28</code> stateless any-instance routing (<a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/" target="_blank" rel="noopener noreferrer">MCP Blog, The 2026-07-28 Specification</a>).</figcaption>
</figure>

## 5. Form Mode (`mode: "form"`) & Restricted `requestedSchema`

Form mode (`mode: "form"`, or omitted `mode`, which defaults to `"form"`) lets a server collect structured, non-sensitive inputs directly inside the client's native UI.

To guarantee that every MCP client—whether a desktop chat app, IDE sidebar, or CLI—can reliably render the form without implementing a full arbitrary JSON Schema engine, `requestedSchema` is strictly limited to **flat objects** whose properties are primitives or enums. Nested objects, `$ref` pointers, and arbitrary nested arrays are disallowed; arrays are permitted **only** for multi-select enums.

The five supported property types are:

1. **String:** `type: "string"`, with optional `title`, `description`, `minLength`, `maxLength`, `default`, and `format` (`"email"`, `"uri"`, `"date"`, `"date-time"`).
2. **Number / Integer:** `type: "number"` or `"integer"`, with optional `title`, `description`, `minimum`, `maximum`, and `default`.
3. **Boolean:** `type: "boolean"`, with optional `title`, `description`, and `default`.
4. **Single-select Enum:**
   - Untiled: `type: "string"`, `enum: ["Red", "Green", "Blue"]`.
   - Titled (**SEP-1330**): `type: "string"`, `oneOf: [{ "const": "#FF0000", "title": "Red" }, { "const": "#00FF00", "title": "Green" }]`.
5. **Multi-select Enum Array:**
   - Untiled: `type: "array"`, `minItems`, `maxItems`, `items: { "type": "string", "enum": [...] }`.
   - Titled (**SEP-1330**): `type: "array"`, `items: { "anyOf": [{ "const": "#FF0000", "title": "Red" }, ...] }`.

### Example `elicitation/create` Payload (`2026-07-28` MRTR)

Inside `InputRequiredResult.inputRequests`, the server emits:

```json
{
  "method": "elicitation/create",
  "params": {
    "mode": "form",
    "message": "Please provide your contact information",
    "requestedSchema": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "description": "Your full name"
        },
        "email": {
          "type": "string",
          "format": "email",
          "description": "Your email address"
        },
        "age": {
          "type": "number",
          "minimum": 18,
          "description": "Your age"
        }
      },
      "required": ["name", "email"]
    }
  }
}
```

When the user fills out and submits the form, the client retries the original request with the validated `inputResponses` entry:

```json
{
  "action": "accept",
  "content": {
    "name": "Monalisa Octocat",
    "email": "octocat@github.com",
    "age": 30
  }
}
```

## 6. URL Mode (`mode: "url"`)

URL mode (**SEP-1036**) directs the user to an external HTTPS page for sensitive interactions that **MUST NOT** pass through the MCP client or LLM context—such as entering API keys, passwords, payment credentials, or completing a third-party OAuth consent screen.

> **Important distinction:** URL mode is **not** for authorizing the MCP client to the MCP server itself (that is handled by **MCP Authorization**). URL mode is used when the MCP server needs the user to interact directly with the server's own web UI or act as an OAuth client to a **third-party** resource server.

### Example URL Mode Request (`2026-07-28`)

```json
{
  "method": "elicitation/create",
  "params": {
    "mode": "url",
    "url": "https://mcp.example.com/ui/set_api_key",
    "message": "Please provide your API key to continue."
  }
}
```

When the user consents to open the URL, the client returns an `accept` response with `content` omitted:

```json
{
  "action": "accept"
}
```

In `2026-07-28`, `action: "accept"` signals only that the user agreed to open the URL. The sensitive interaction completes out-of-band in the browser, and the server verifies completion via `requestState` (or server-side stored state) when the client retries the original request. (By contrast, the older `2025-11-25` revision included an `elicitationId` UUID, optional `notifications/elicitation/complete`, and JSON-RPC error `-32042` `URLElicitationRequiredError`.)

## 7. Response Actions (`accept` | `decline` | `cancel`)

Every elicitation response—whether Form mode or URL mode—uses a three-state `action` enum so servers can distinguish deliberate refusal from accidental dismissal:

1. **`"accept"`:** The user explicitly approved the request. In Form mode, `content` contains the schema-validated object; in URL mode, `content` is omitted.
2. **`"decline"`:** The user explicitly rejected the request (e.g., clicked "Reject" or "No"). `content` is omitted.
3. **`"cancel"`:** The user dismissed the prompt without making a choice (e.g., closed the modal, pressed `Escape`, or the browser failed to load). `content` is omitted.

<figure class="mfig-frame">
<img src="/images/mcp-elicitation/fig03-mcp-inspector.avif" alt="Official MCP Inspector web interface for testing MCP servers, tools, and elicitation flows" loading="lazy" />
<figcaption>FIG 04 // The official MCP Inspector UI, used to inspect capabilities, invoke tools, and test interactive client-server flows (<a href="https://modelcontextprotocol.io/docs/concepts/elicitation" target="_blank" rel="noopener noreferrer">MCP Documentation</a>).</figcaption>
</figure>

## 8. Normative Security Rules

Because Elicitation bridges untrusted or semi-trusted external servers with a human user's browser and credentials, the MCP specification defines strict **normative (`MUST` / `MUST NOT`) security requirements**:

1. **No Secrets in Form Mode:** Servers **MUST NOT** use Form mode (`mode: "form"`) to request passwords, API keys, access tokens, or payment credentials. Any secret collection **MUST** use URL mode (`mode: "url"`).
2. **Clear Server Attribution & Consent:** Clients **MUST** clearly display which MCP server is requesting information, provide explicit decline and cancel controls, allow users to review and edit form values before submission, and show the full target URL (highlighting the domain/host and warning on Punycode/IDN homographs) before opening any URL.
3. **Safe URL Handling:**
   - Servers **MUST NOT** embed PII, credentials, or pre-authenticated tokens inside the `url` parameter, and **SHOULD** use HTTPS in all non-development environments.
   - Clients **MUST NOT** auto-prefetch the URL or its metadata, **MUST NOT** open it without explicit user consent, and **MUST** launch it in an isolated browser context where neither the client nor the LLM can inspect keystrokes or cookies (for example, `SFSafariViewController` on iOS rather than an embedded `WKWebView`).
4. **Phishing Mitigation (User Identity Binding):** Servers **MUST** bind URL-mode elicitation requests to the authenticated user identity (for example, matching the MCP Authorization `sub` claim with a browser session cookie on an intermediate `/connect` landing page before redirecting to a third-party OAuth Authorization Server). Without identity binding, an attacker could trick a victim into completing the attacker's OAuth flow and linking the victim's account to the attacker's session.

## 9. SDK Support: TypeScript & Python

Both official MCP SDKs wrap elicitation behind ergonomic server-side helpers:

### TypeScript (`@modelcontextprotocol/server`)

Clients declare `capabilities: { elicitation: { form: {}, url: {} } }`, and tool handlers call `ctx.mcpReq.elicitInput(...)`:

```ts
const result = await ctx.mcpReq.elicitInput({
  mode: "form",
  message: "Confirm deployment target",
  requestedSchema: {
    type: "object",
    properties: {
      environment: {
        type: "string",
        oneOf: [
          { const: "staging", title: "Staging" },
          { const: "production", title: "Production" },
        ],
      },
      confirm: { type: "boolean", default: false },
    },
    required: ["environment", "confirm"],
  },
});

if (result.action === "accept" && result.content?.confirm) {
  // Proceed with deployment to result.content.environment
}
```

### Python (`mcp` / `FastMCP`)

In Python's `FastMCP`, tools accept `ctx: Context` and call `await ctx.elicit(...)` with a `dataclass` or Pydantic model for strongly-typed schema generation and response parsing:

```python
from pydantic import BaseModel, Field
from mcp.server.fastmcp import Context, FastMCP

mcp = FastMCP("DeployServer")

class DeployConfirmation(BaseModel):
    environment: str = Field(description="Target environment")
    confirm: bool = Field(default=False, description="Confirm deployment")

@mcp.tool()
async def deploy_service(ctx: Context, service: str) -> str:
    result = await ctx.elicit(
        message=f"Confirm deployment for {service}",
        response_type=DeployConfirmation,
    )
    if result.action == "accept" and result.data.confirm:
        return f"Deployed {service} to {result.data.environment}"
    return "Deployment cancelled"
```

## Summary

MCP Elicitation turns human-in-the-loop confirmation and missing-input recovery from fragile prompt engineering into a strict, client-controlled protocol primitive. By separating in-band structured **Form Mode** (`requestedSchema` + SEP-1330 titled enums) from out-of-band **URL Mode** (SEP-1036), enforcing normative browser-isolation and identity-binding rules, and adopting **stateless Multi Round-Trip Requests (MRTR)** in the `2026-07-28` specification, MCP gives agents a safe, horizontally scalable way to ask humans at the exact moment it matters.

<p class="mfig-source-note"><strong>Primary Sources & References:</strong> <a href="https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — Model Context Protocol (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr" target="_blank" rel="noopener noreferrer">Multi Round-Trip Requests (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog" target="_blank" rel="noopener noreferrer">Key Changes (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/specification/2025-11-25/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — Model Context Protocol (2025-11-25)</a> · <a href="https://modelcontextprotocol.io/specification/2025-06-18/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — Model Context Protocol (2025-06-18)</a> · <a href="https://modelcontextprotocol.io/docs/concepts/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — MCP Documentation</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/" target="_blank" rel="noopener noreferrer">The 2026-07-28 Specification</a> · <a href="https://blog.modelcontextprotocol.io/posts/2025-11-25-first-mcp-anniversary/" target="_blank" rel="noopener noreferrer">One Year of MCP: November 2025 Spec Release</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol" target="_blank" rel="noopener noreferrer">modelcontextprotocol/modelcontextprotocol</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1036" target="_blank" rel="noopener noreferrer">SEP-1036: URL Mode Elicitation (PR #1036)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1330" target="_blank" rel="noopener noreferrer">SEP-1330: Enum Schema Improvements (PR #1330)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322" target="_blank" rel="noopener noreferrer">SEP-2322: Multi Round-Trip Requests (PR #2322)</a> · <a href="https://github.com/modelcontextprotocol/typescript-sdk" target="_blank" rel="noopener noreferrer">modelcontextprotocol/typescript-sdk</a> · <a href="https://github.com/modelcontextprotocol/python-sdk" target="_blank" rel="noopener noreferrer">modelcontextprotocol/python-sdk</a></p>
