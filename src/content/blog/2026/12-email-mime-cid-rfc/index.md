---
title: "How Do Emails Embed Images and HTML? A Complete RFC Guide to Content-ID (cid:)"
description: "Why email began as 7-bit ASCII text and how MIME, multipart/related, Base64, and Content-ID (cid:) embed HTML and inline images across 7 core IETF RFCs."
pubDate: 2026-12-22T16:04:00+01:00
category: "Backend Engineering"
featured: false
author: "Alex Trinity"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial monochrome diagram cover illustrating nested MIME containers linking an HTML email body to an inline PNG image via a Content-ID cid reference"
tags: ["Email", "MIME", "RFC", "Backend Engineering", "Networking", "HTML Email", "SMTP", "Base64"]
keywords: ["Content-ID", "cid URL scheme", "inline image email", "MIME multipart related", "RFC 5322", "RFC 2045", "RFC 2046", "RFC 2183", "RFC 2387", "RFC 2392", "RFC 2557", "MHTML", "Content-Disposition inline", "Base64 email overhead", "CRLF 76 chars", "msg-id angle brackets", "Gmail 102KB clipping", "Outlook OWA CID", "multipart mixed alternative", "email HTML embedding"]
---

# How Do Emails Embed Images and HTML? A Complete RFC Guide to Content-ID (`cid:`)

If you have ever inspected the raw source of an email and stumbled across `<img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com">`, you were looking at a clever workaround for a constraint from the 1980s. **Email was originally designed to carry only 7-bit ASCII plain text.** It had no concept of HTML formatting, UTF-8 characters, PNG logos, or PDF attachments.

The short answer to how modern email carries rich HTML and inline images is **MIME** (Multipurpose Internet Mail Extensions). Instead of sending one flat block of text, MIME turns a single email into **nested containers** separated by boundary strings: an HTML part holds the layout, an image part holds the binary file encoded as **Base64** text, a **`Content-ID`** header stamps a unique label onto that image, and the HTML references that label using a **`cid:`** URL. Seven core **IETF** (Internet Engineering Task Force) **RFC** standards govern every single line of that contract.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://www.rfc-editor.org/info/rfc5322/" target="_blank" rel="noopener noreferrer">RFC 5322 — Internet Message Format</a> · <a href="https://www.rfc-editor.org/info/rfc2045/" target="_blank" rel="noopener noreferrer">RFC 2045 — Multipurpose Internet Mail Extensions (MIME) Part One: Format of Internet Message Bodies</a> · <a href="https://www.rfc-editor.org/info/rfc2046/" target="_blank" rel="noopener noreferrer">RFC 2046 — Multipurpose Internet Mail Extensions (MIME) Part Two: Media Types</a> · <a href="https://www.rfc-editor.org/info/rfc2183/" target="_blank" rel="noopener noreferrer">RFC 2183 — Communicating Presentation Information in Internet Messages: The Content-Disposition Header Field</a> · <a href="https://www.rfc-editor.org/info/rfc2387/" target="_blank" rel="noopener noreferrer">RFC 2387 — The MIME Multipart/Related Content-type</a> · <a href="https://www.rfc-editor.org/info/rfc2392/" target="_blank" rel="noopener noreferrer">RFC 2392 — Content-ID and Message-ID Uniform Resource Locators</a> · <a href="https://www.rfc-editor.org/info/rfc2557/" target="_blank" rel="noopener noreferrer">RFC 2557 — MIME Encapsulation of Aggregate Documents, such as HTML (MHTML)</a> — All canonical URLs verified HTTP 200 on December 22, 2026.</p>

---

## 1. The Short Answer: From 7-Bit Text to Nested MIME Containers

Legacy mail relays inherited strict assumptions from early text-only protocols:

- **7-bit ASCII characters only:** Bytes above `0x7F` could be stripped, corrupted, or rejected in transit.
- **Line length limits:** Under **RFC 5322 §2.1.1**, each line MUST be **≤ 998 characters** and SHOULD be **≤ 78 characters** (excluding `CRLF`), matching **RFC 5321** SMTP (*Simple Mail Transfer Protocol*)’s 1000-octet limit including `CRLF`.
- **One flat body:** There was no native way to tell a mail client "this chunk is HTML, this chunk is an inline logo meant for the header, and this chunk is a PDF the user should download."

**MIME** solves all three constraints without breaking text-only relays. It slices one message into labeled boxes using a `boundary` delimiter, declares each box's format with `Content-Type`, encodes binary payloads into safe printable ASCII via **Base64**, and lets an HTML part point directly to a sibling image part via `cid:`.

<figure class="mfig"><img src="/images/email-mime-cid-rfc/fig01-mime-container-tree.svg" alt="Monochrome diagram showing the canonical nested MIME container tree: multipart/mixed wrapping multipart/related, multipart/alternative, text/plain, text/html, inline PNG image, and PDF attachment" width="960" height="460" loading="eager" /><figcaption>FIG 01 // Canonical MIME nesting order: <code>multipart/mixed</code> holds downloadable files alongside a <code>multipart/related</code> group that binds the HTML body (and plain-text fallback) to its inline <code>cid:</code> image parts.</figcaption></figure>

---

## 2. The 7 Core IETF RFCs Behind Inline Email Images

Every header, boundary line, angle bracket, and URL scheme in a `cid:` email traces back to seven Standards Track RFCs published between 1996 and 2008.

| # | RFC | Official Title | Date | Author(s) / Editor | Status (Obsoletes / Updates) | Key Sections for `cid:` |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | [RFC 5322](https://www.rfc-editor.org/info/rfc5322/) | *Internet Message Format* | Oct 2008 | P. Resnick, Ed. (Qualcomm Incorporated) | Obsoletes RFC 2822; Updates RFC 4021; Updated by RFC 6854 | **§2.1.1** Line lengths (≤ 998 MUST, ≤ 78 SHOULD); **§3.6.4** `msg-id` (`<id-left@id-right>`) |
| 2 | [RFC 2045](https://www.rfc-editor.org/info/rfc2045/) | *Multipurpose Internet Mail Extensions (MIME) Part One: Format of Internet Message Bodies* | Nov 1996 | N. Freed (Innosoft), N. Borenstein (First Virtual) | Obsoletes RFC 1521, 1522, 1590; Updated by RFC 2184, 2231, 5335, 6532 | **§2.1** CRLF; **§4** `MIME-Version`; **§5** `Content-Type`; **§6.7** Quoted-Printable; **§6.8** Base64 (≤ 76 chars/line); **§7** `Content-ID` |
| 3 | [RFC 2046](https://www.rfc-editor.org/info/rfc2046/) | *Multipurpose Internet Mail Extensions (MIME) Part Two: Media Types* | Nov 1996 | N. Freed (Innosoft), N. Borenstein (First Virtual) | Obsoletes RFC 1521, 1522, 1590; Updated by RFC 2646, 3798, 5147, 6657, etc. | **§4.1** `text/*` & `charset`; **§4.2** `image/*`; **§5.1.1** `boundary` syntax; **§5.1.2** Nesting; **§5.1.3** `mixed`; **§5.1.4** `alternative` |
| 4 | [RFC 2183](https://www.rfc-editor.org/info/rfc2183/) | *Communicating Presentation Information in Internet Messages: The Content-Disposition Header Field* | Aug 1997 | R. Troost (New Century Systems), S. Dorner (QUALCOMM), K. Moore, Ed. (Univ. of Tennessee) | Info page lists **Obsoletes: RFC 1806** (original text header prints `Updates: 1806`); Updated by RFC 2184, 2231 | **§2.1** `inline`; **§2.2** `attachment`; **§2.3** `filename`; **§2.9** Disposition & `multipart` |
| 5 | [RFC 2387](https://www.rfc-editor.org/info/rfc2387/) | *The MIME Multipart/Related Content-type* | Aug 1998 | E. Levinson | Obsoletes RFC 2112 | **§3.1** `type` parameter (MUST); **§3.2** `start` parameter; **§3.3** `start-info`; **§4** Fallback `Content-Disposition` |
| 6 | [RFC 2392](https://www.rfc-editor.org/info/rfc2392/) | *Content-ID and Message-ID Uniform Resource Locators* | Aug 1998 | E. Levinson | Obsoletes RFC 2111 | **§2** `mid:` and `cid:` URL schemes (strip `<>`, `%hh` percent-encoding) |
| 7 | [RFC 2557](https://www.rfc-editor.org/info/rfc2557/) | *MIME Encapsulation of Aggregate Documents, such as HTML (MHTML)* | Mar 1999 | J. Palme (Stockholm Univ./KTH), A. Hopmann (Microsoft), N. Shelness (Lotus) | Obsoletes RFC 2110 | **§4.2** `Content-Location`; **§4.4** URI encoding; **§7** `multipart/related`; **§8.2–8.3** URI resolution; **§9.5** `cid:` example; **§9.6** Nesting rules |

> **Subtle archival detail on RFC 2183:** If you compare the official RFC Editor metadata page with the raw plain-text document, `rfc-editor.org/info/rfc2183/` lists **`Obsoletes: RFC 1806`**, whereas the original August 1997 RFC 2183 text header itself printed **`Updates: 1806`**. In practice, RFC 2183 is the authoritative specification for `Content-Disposition: inline` and `attachment`.

---

## 3. Annotated Raw Packet Walkthrough

Here is a minimal, valid `multipart/related` email embedding a single PNG image inside HTML, with every line mapped to the RFC that defines it:

```text
MIME-Version: 1.0                                      # RFC 2045 §4
Content-Type: multipart/related;                       # RFC 2387 §3
  type="text/html";                                    # RFC 2387 §3.1 (required root type)
  boundary="rel_boundary"                              # RFC 2046 §5.1.1 (1–70 chars)

--rel_boundary                                         # RFC 2046 §5.1.1 (opening delimiter)
Content-Type: text/html; charset="utf-8"               # RFC 2046 §4.1 (text media type)
Content-Transfer-Encoding: quoted-printable            # RFC 2045 §6.7 (safe text encoding)

<html>
  <body>
    <p>Hello from an inline image:</p>
    <img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com" alt="Inline" />
                                                       # RFC 2392 §2 & RFC 2557 §8.3, §9.5
  </body>
</html>

--rel_boundary                                         # RFC 2046 §5.1.1 (next body part)
Content-Type: image/png; name="Inline.png"             # RFC 2046 §4.2 (image media type)
Content-Transfer-Encoding: base64                      # RFC 2045 §6.8 (≤ 76 chars/line)
Content-ID: <6583CF49B56F42FEA6A4A118F46F96FB@example.com>
                                                       # RFC 2045 §7 & RFC 5322 §3.6.4
Content-Disposition: inline; filename="Inline.png"     # RFC 2183 §2.1, §2.3 & RFC 2387 §4

iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==
                                                       # Base64 PNG payload (76-char wrap)
--rel_boundary--                                       # RFC 2046 §5.1.1 (closing delimiter)
```

<figure class="mfig"><img src="/images/email-mime-cid-rfc/fig02-cid-rfc-packet-map.svg" alt="Monochrome packet map diagram connecting the raw lines of a multipart/related email directly to RFC 5322, RFC 2045, RFC 2046, RFC 2183, RFC 2387, RFC 2392, and RFC 2557" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // Line-by-line RFC mapping of a raw <code>multipart/related</code> message: the HTML <code>src="cid:..."</code> attribute strips the angle brackets required by the sibling part's <code>Content-ID: &lt;...&gt;</code> header.</figcaption></figure>

Notice how the blank line between each part's headers and its body is significant — it is a single empty `CRLF` line (`\r\n\r\n`) telling the parser where metadata ends and payload begins.

---

## 4. Key Syntax Rules Developers Get Wrong

### 4.1 `Content-ID` Requires `<...>` Angle Brackets; `cid:` Must Strip Them

- **In the MIME header (`RFC 2045 §7`, `RFC 5322 §3.6.4`):** `Content-ID` follows the exact same `msg-id` grammar as `Message-ID`:
  ```text
  msg-id = [CFWS] "<" id-left "@" id-right ">" [CFWS]
  ```
  It **must** include `<` and `>` angle brackets, contain no internal whitespace (`CFWS` = *Comments and Folding White Space*, allowed only outside the brackets), and be **globally unique** (conventionally a random token or UUID on the left and your domain on the right).
- **In the HTML attribute (`RFC 2392 §2`):** A `cid:` URL **strips** the angle brackets and percent-decodes any `%hh` escapes before matching the header:
  - Header: `Content-ID: <6583CF49B56F42FEA6A4A118F46F96FB@example.com>`
  - HTML: `<img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com">`
- **Best practice:** Stick strictly to plain ASCII characters (`A–Z`, `a–z`, `0–9`, `-`, `.`, `@`) so you never trigger inconsistent percent-encoding parsers across mail clients.

### 4.2 Base64 Overhead: +33.3% Payload, ~36.8% on the Wire

Under **RFC 2045 §6.8**, Base64 packs every **3 bytes (24 bits)** of binary image data into **4 printable ASCII characters**, padding the tail with `=` when needed:

- **Raw Base64 expansion:** `4 / 3 ≈ 1.3333×` (**+33.3%**, plus 0–2 `=` padding bytes).
- **Line-wrapping overhead:** Lines MUST be **≤ 76 characters**. Adding `CRLF` (2 bytes) after every 76 characters adds `2 / 76 ≈ +2.63%` on top of the expanded payload (`1.3333 × 1.0263 ≈ 1.3684`), for **~36.8% total wire overhead** before counting MIME headers.
- **Why boundaries stay safe:** The Base64 alphabet contains no hyphen (`-`), so encoded image bytes can never accidentally match a `--boundary` delimiter line.

### 4.3 Canonical MIME Nesting Order

When an email contains a plain-text fallback, HTML with inline images, **and** a real downloadable attachment, use this canonical structure:

```text
multipart/mixed                        # Outer container for downloadable attachments
├── multipart/related                  # Groups HTML root + inline cid: images
│   ├── multipart/alternative          # Plain-text fallback + rich HTML version
│   │   ├── text/plain; charset=utf-8
│   │   └── text/html; charset=utf-8   # References <img src="cid:logo@example.com">
│   └── image/png                      # Content-ID: <logo@example.com>, inline
└── application/pdf                    # Content-Disposition: attachment
```

*(You will also encounter the valid variant `multipart/mixed` → `multipart/alternative` → [`text/plain`, `multipart/related` → [`text/html`, `image/*`]]. Whichever order you pick, the hard rule is the same: every `cid:` image MUST live inside the **same** `multipart/related` container as the `text/html` part that references it.)*

### 4.4 `multipart/related` Parameters (`type` and `start`)

Under **RFC 2387 §3.1–3.2**:

- **`type` is mandatory:** It declares the root part's media type (e.g., `type="text/html"` or `type="multipart/alternative"`).
- **`start` is optional:** It names the root part's `Content-ID`. If omitted, the **first body part** inside `multipart/related` is assumed to be the root.
- **Legacy fallback (`RFC 2387 §4`):** Always pair `Content-ID` with `Content-Disposition: inline; filename="..."`. Clients that do not understand `multipart/related` fall back to treating parts as `multipart/mixed` and use `Content-Disposition` to decide whether to display the file inline or as an attachment.

---

## 5. Real-World Mail Client Compatibility

Standards describe the ideal world; production mail clients enforce their own quirks.

| Behavior | Gmail | Exchange Server / Outlook | Apple Mail |
| :--- | :--- | :--- | :--- |
| **Base64 `data:` URI** | Often strips `data:` URIs in HTML; directly inflates HTML toward the **~102 KB clipping limit**. | Blocked in Outlook Desktop (Word rendering engine) and poorly supported across versions. | Generally renders `data:` URIs, though it still bloats message size. |
| **`cid:` inline images** | Good support inside a clean `multipart/related` wrapper. Without `multipart/related`, Gmail shows the image as an attachment chip. | **Desktop Outlook (Win/Mac):** Good support. **Outlook on the Web (OWA) / New Outlook:** Stricter — malformed brackets, missing `Content-Disposition`, or unusual nesting can drop images or turn them into attachments. | High compatibility; may list an inline image in the attachment bar if `Content-Disposition` is missing or set to `attachment`. |
| **~102 KB HTML clipping** | Truncates raw HTML/CSS above **~102 KB** with `[Message clipped]`. External `https://` images do not count; `data:` URIs do; `cid:` binaries live in separate MIME parts so they avoid HTML clipping (though they still count toward total mail size limits). | No equivalent 102 KB web truncation rule, though corporate firewalls often block external images until the user clicks *Download Pictures*. | No equivalent 102 KB web truncation rule. |
| **Missing `Content-ID` / `multipart/related`** | Falls back to `multipart/mixed` and exposes orphaned images as attachments. | Falls back to exposing orphaned images as downloadable attachments. | Shows orphaned images in the attachment bar. |

### Choosing Between the Three Ways to Put an Image in Email

| Method | Best Use Case | Pros | Trade-offs |
| :--- | :--- | :--- | :--- |
| **Hosted `https://` URL** | Newsletters, marketing, bulk transactional mail | Zero MIME bloat; easy updates and CDN caching; never triggers Gmail 102 KB clipping from image bytes | Blocked by default in privacy-strict clients; requires external hosting |
| **`cid:` Inline Image (`multipart/related`)** | Internal reports, offline-safe receipts, small brand logos | Self-contained; renders without external network requests; avoids Gmail HTML clipping | **~36.8% Base64+CRLF wire bloat**; counts toward total mail size; OWA/New Outlook strictness |
| **Base64 `data:` URI** | Avoid in email | Single-file simplicity in web browsers only | Blocked by Outlook and Gmail; triggers Gmail 102 KB clipping almost immediately |

---

## 6. Complete Glossary (19 Essential Terms)

| Term / Acronym | Definition |
| :--- | :--- |
| **IETF** | *Internet Engineering Task Force* — the open standards organization that develops core Internet protocols. |
| **RFC** | *Request for Comments* — formal IETF specification documents defining Internet standards. |
| **MIME** | *Multipurpose Internet Mail Extensions* — extends 7-bit text email to carry HTML, UTF-8, images, and attachments. |
| **`cid:`** | Content-ID URL scheme (`RFC 2392`) referencing another body part inside the same email message. |
| **`Content-ID`** | Header field (`<id-left@id-right>`) assigning a globally unique identifier to a MIME body part (`RFC 2045 §7`). |
| **`Content-Disposition`** | Header declaring whether a part should be rendered `inline` inside the body or as a downloadable `attachment` (`RFC 2183`). |
| **`Content-Location`** | Header attaching a URI to a MIME body part so relative links inside an MHTML document can resolve (`RFC 2557`). |
| **`multipart/related`** | Composite MIME type bundling a root document (e.g., HTML) with the resources it references (`RFC 2387`). |
| **`multipart/mixed`** | Composite MIME type combining independent parts such as a message body and separate file attachments (`RFC 2046 §5.1.3`). |
| **`multipart/alternative`** | Composite MIME type carrying multiple representations of the same content, such as `text/plain` and `text/html` (`RFC 2046 §5.1.4`). |
| **`boundary`** | Unique delimiter string (1–70 chars, not ending with whitespace) separating MIME body parts (`RFC 2046 §5.1.1`). |
| **Base64** | Binary-to-text encoding mapping 3 bytes into 4 printable ASCII chars (`+33.3%` payload, 76-char line wrap, `RFC 2045 §6.8`). |
| **MHTML** | *MIME Encapsulation of Aggregate Documents, such as HTML* — standard packaging HTML with embedded resources (`RFC 2557`). |
| **CRLF** | *Carriage Return + Line Feed* (`\r\n`, octets `0x0D 0x0A`), the mandatory line terminator in email headers and SMTP. |
| **7-bit ASCII** | Original 128-character encoding assumed by legacy RFC 822 / SMTP mail systems. |
| **UTF-8** | Variable-width Unicode encoding widely used in modern email bodies and internationalized `RFC 6532` headers. |
| **`msg-id`** | Angle-bracketed unique message or body-part identifier syntax defined in `RFC 5322 §3.6.4`. |
| **`id-left@id-right`** | Two-part local-token and domain structure inside `msg-id` designed to guarantee global uniqueness. |
| **Percent-encoding** | `%hh` hexadecimal escaping for reserved or URL-unsafe characters (`RFC 2392`, `RFC 3986`). |

---

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> Core 7 RFCs: <a href="https://www.rfc-editor.org/info/rfc5322/" target="_blank" rel="noopener noreferrer">RFC 5322</a> · <a href="https://www.rfc-editor.org/info/rfc2045/" target="_blank" rel="noopener noreferrer">RFC 2045</a> · <a href="https://www.rfc-editor.org/info/rfc2046/" target="_blank" rel="noopener noreferrer">RFC 2046</a> · <a href="https://www.rfc-editor.org/info/rfc2183/" target="_blank" rel="noopener noreferrer">RFC 2183</a> · <a href="https://www.rfc-editor.org/info/rfc2387/" target="_blank" rel="noopener noreferrer">RFC 2387</a> · <a href="https://www.rfc-editor.org/info/rfc2392/" target="_blank" rel="noopener noreferrer">RFC 2392</a> · <a href="https://www.rfc-editor.org/info/rfc2557/" target="_blank" rel="noopener noreferrer">RFC 2557</a> · Related RFCs &amp; compatibility: <a href="https://www.rfc-editor.org/info/rfc5321/" target="_blank" rel="noopener noreferrer">RFC 5321 (SMTP)</a> · <a href="https://www.rfc-editor.org/info/rfc2231/" target="_blank" rel="noopener noreferrer">RFC 2231 (filename*=)</a> · <a href="https://www.rfc-editor.org/info/rfc3986/" target="_blank" rel="noopener noreferrer">RFC 3986 (URI)</a> · <a href="https://www.rfc-editor.org/info/rfc6532/" target="_blank" rel="noopener noreferrer">RFC 6532 (UTF-8 Headers)</a> · <a href="https://www.rfc-editor.org/info/rfc4648/" target="_blank" rel="noopener noreferrer">RFC 4648 (Base64)</a> · <a href="https://www.rfc-editor.org/info/rfc2822/" target="_blank" rel="noopener noreferrer">RFC 2822</a> · <a href="https://www.rfc-editor.org/info/rfc1806/" target="_blank" rel="noopener noreferrer">RFC 1806</a> · <a href="https://www.rfc-editor.org/info/rfc2110/" target="_blank" rel="noopener noreferrer">RFC 2110</a> · <a href="https://www.rfc-editor.org/info/rfc2111/" target="_blank" rel="noopener noreferrer">RFC 2111</a> · <a href="https://www.rfc-editor.org/info/rfc2112/" target="_blank" rel="noopener noreferrer">RFC 2112</a> · <a href="https://www.caniemail.com/" target="_blank" rel="noopener noreferrer">Can I email</a> — All URLs verified HTTP 200 on December 22, 2026.</p>
