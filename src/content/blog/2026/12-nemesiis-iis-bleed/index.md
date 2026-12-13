---
title: "NemesIIS (CVE-2026-142748) & IIS2Bleed (CVE-2026-145705): Plain-Language Deep Dive, PoC Analysis, and Complete Glossary"
description: "An accessible yet technically complete breakdown of December 2026's critical Windows IIS vulnerabilities—NemesIIS (CVE-2026-142748), IIS2Bleed (CVE-2026-145705), and CVE-2026-105519—covering everyday analogies, CodeDom and HTTP.sys internals, GitHub PoC & defensive tool analysis, trojanized PoC warnings, remediation, and a full terminology glossary."
pubDate: 2026-12-13T05:29:41+01:00
category: "Security"
tags: ["IIS", "ASP.NET", "NemesIIS", "IIS2Bleed", "CVE-2026-142748", "CVE-2026-145705", "Windows Security", "RCE"]
keywords: ["NemesIIS CVE-2026-142748", "IIS2Bleed CVE-2026-145705", "IIS Bleed HTTP.sys", "CVE-2026-105519 IIS bypass", "ASP.NET CodeDom VBCodeGenerator", "ExternalSource pragma code injection", "triple-dot path normalization", "cookieless session rewriting", "HTTP.sys out-of-bounds read CWE-125", "HTTP/2 HTTP/3 multipart byte-range", "web.config machineKey leak", "ViewState deserialization RCE", "w3wp.exe worker process", "NemesIIS GitHub PoC analysis", "trojanized GitHub PoC warning", "IIS2heal remediation PowerShell", "CISA KEV December 2026", "rotate ASP.NET machineKey", "Classic ASP.NET vs ASP.NET Core", "Windows Server IIS hardening"]
featured: false
author: "Alex.Hsiao"
readTime: "15 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover illustrating NemesIIS (CVE-2026-142748) and IIS2Bleed (CVE-2026-145705) attack chains on Windows IIS servers"
---

# NemesIIS (CVE-2026-142748) & IIS2Bleed (CVE-2026-145705): Plain-Language Deep Dive, PoC Analysis, and Complete Glossary

In early December 2026, Windows server administrators faced one of the most dangerous weeks in modern **Microsoft IIS (Internet Information Services)** history. Within days of Microsoft's December Patch Tuesday, two critical vulnerabilities—**NemesIIS (`CVE-2026-142748`)** and **IIS2Bleed / IIS Bleed (`CVE-2026-145705`)**—alongside an actively exploited companion flaw (**`CVE-2026-105519`**), turned default, out-of-the-box Windows web servers into targets for unauthenticated **Remote Code Execution (RCE)**, ransomware, and cryptographic key theft.

Even if you are not a security researcher—perhaps you are a backend developer, a DevOps engineer, or an IT generalist trying to understand why everyone is urgently patching `.NET Framework` and rebooting servers—this guide explains **both vulnerabilities in plain, everyday language first**, then walks through the exact technical chains, analyzes how public GitHub Proofs of Concept (PoCs) and defensive tools work (while warning against fake trojanized repos), and provides a **complete terminology glossary** at the end.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">NemesIIS: Pre-Authentication Remote Code Execution in Microsoft IIS and ASP.NET Framework</a> · <a href="https://www.huntress.com/blog/nemesiis-exploitation-iis-aspnet" target="_blank" rel="noopener noreferrer">Exploitation of NemesIIS (CVE-2026-142748) Targets IIS Servers Running ASP.NET</a> · <a href="https://unit42.paloaltonetworks.com/nemesiis-cve-2026-142748/" target="_blank" rel="noopener noreferrer">NemesIIS: Critical Unauthenticated Vulnerabilities in Microsoft IIS, ASP.NET Actively Exploited (Updated Dec 12)</a> · <a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">IIS2Bleed CVE-2026-145705: HTTP.sys Leak to RCE</a> · <a href="https://www.microsoft.com/en-us/security/blog/2026/12/11/critical-asp-net-iis-vulnerabilities-exploitation-mitigation-microsoft-defender-guidance/" target="_blank" rel="noopener noreferrer">Critical ASP.NET and IIS vulnerabilities: Exploitation, mitigation, and Microsoft guidance</a></p>

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig01-nemesiis-official.avif" alt="Official Searchlight Cyber NemesIIS (CVE-2026-142748) research visual" loading="lazy" />
  <figcaption>Figure 1 — Searchlight Cyber's disclosure of NemesIIS (<code>CVE-2026-142748</code>), a CVSS 9.8 pre-authentication RCE affecting Classic ASP.NET on .NET Framework under IIS. Source: <a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">slcyber.io/research/nemesiis</a>.</figcaption>
</figure>

---

## 1. Plain-Language Primer: Two Ways to Break Into the Same Building

Before diving into compiler pragmas and kernel drivers, imagine a Windows IIS web server as a busy restaurant kitchen:

- **NemesIIS (`CVE-2026-142748`) is "The Clerk Who Copies Your Address Into the Recipe."**
  When a customer requests a web page in **Classic ASP.NET** (the older .NET Framework web engine, *not* modern ASP.NET Core), the server compiles that page on the fly into a temporary program. To keep track of where the page came from, the code generator writes the file's path inside a harmless label—like writing a customer's street address in the margin of a recipe card.
  NemesIIS happens because an attacker can send a bizarrely formatted URL containing old-fashioned directory shortcuts (`...` triple-dots), a legacy session marker (`/(S(...))/`), and special characters like curly quotation marks and an invisible Unicode line separator (`U+2028`). The server's sanitizer fails to strip those special characters. As a result, the rest of the URL **spills out of the margin label and becomes actual recipe instructions**—which the server immediately compiles and executes. No password, no login, and no custom application code required.

- **IIS2Bleed / IIS Bleed (`CVE-2026-145705`) is "The Torn Receipt From the Manager's Desk."**
  Before any web request even reaches ASP.NET, it passes through **`HTTP.sys`**, a high-speed Windows kernel-mode driver that handles raw network traffic and caches files. When a client sends a valid **HTTP/2 or HTTP/3** request asking for multiple byte ranges at once (like asking for "pages 2–4 and pages 8–10" of a PDF), `HTTP.sys` miscounts the boundary size. Instead of stopping at the end of the requested file, it keeps reading into **adjacent kernel memory** and hands that raw memory back to the stranger.
  Why is leaking random memory catastrophic? Because `HTTP.sys` caches `web.config` files—the master configuration files that store database passwords and the server's cryptographic **`<machineKey>`**. Once an attacker steals the `<machineKey>`, they can forge trusted **ViewState** payloads and gain full remote code execution.

### At-a-Glance Comparison of the December 2026 IIS Trio

| Vulnerability | NemesIIS (`CVE-2026-142748`) | IIS2Bleed / IIS Bleed (`CVE-2026-145705`) | Companion Flaw (`CVE-2026-105519`) |
| :--- | :--- | :--- | :--- |
| **Vulnerability Class** | Code Injection (CWE-94) | Out-of-Bounds Read (CWE-125) → Chained RCE | Path-Equivalence Authorization Bypass |
| **Affected Layer** | Classic ASP.NET (`System.Web.dll` / `CodeDom`) | Windows Kernel (`HTTP.sys`) over HTTP/2 & HTTP/3 | IIS / ASP.NET Forms Auth & `<authorization>` rules |
| **CVSS Score** | **9.8 (Critical)** | **7.5 (High)** standalone / **~9.8** when chained to RCE | **8.1 (High/Critical)** |
| **Auth Required?** | None (Pre-Authentication) | None (Pre-Authentication) | None (Pre-Authentication) |
| **ASP.NET Core Affected?** | **No** (`.NET Framework` 3.5, 4.6.2–4.8.1 only) | **Yes, if behind `HTTP.sys` with HTTP/2 or HTTP/3** (memory leak) | **No** (Classic ASP.NET Forms Auth only) |
| **What Fixes It?** | Dec 8, 2026 **.NET Framework** update + **Reboot** | Dec 8, 2026 **Windows OS** cumulative update + **Reboot** | Dec 10, 2026 **OOB Windows OS** update + **Reboot** |

---

## 2. Inside NemesIIS (`CVE-2026-142748`): The 3-Step Pre-Auth RCE Chain

Discovered by Searchlight Cyber researcher **Adam Kues** (and co-reported with OpenAI), NemesIIS is remarkable because **a completely blank, default IIS installation with zero custom web pages is vulnerable**. Here is how the three-stage logic chain works from a single HTTP `GET` request:

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig03-nemesiis-chain-en.svg" alt="Diagram of the three-stage NemesIIS (CVE-2026-142748) pre-authentication RCE chain from HTTP GET request to w3wp.exe execution" loading="lazy" />
  <figcaption>Figure 2 — The NemesIIS (<code>CVE-2026-142748</code>) exploitation chain: legacy triple-dot path normalization, cookieless session rewriting, and <code>VBCodeGenerator</code> pragma breakout inside <code>CodeDom</code>.</figcaption>
</figure>

### Step 1: Escaping the Web Root with Triple-Dot (`...`) Normalization
Normally, a web server locks requests inside its web root folder (such as `C:\inetpub\wwwroot`). Even if an attacker sends `../../../`, modern path checks stop them from climbing into `C:\Windows\`. However, in `.NET Framework` configurations using legacy path handling (for example, when `targetFramework` is below `4.6.2` or `Switch.System.IO.UseLegacyPathHandling=true`—which is the default on a stock IIS site with no `web.config` override), legacy normalization rules treat multi-dot sequences (`...`) inconsistently. Combined with deep path segments, the attacker can pivot out of `wwwroot` and point the request at a **stock `.aspx` file** sitting inside Windows' own `C:\Windows\WinSxS\` component store (such as built-in Web Administration or PowerShell Web Access / RD Web Access pages).

### Step 2: Smuggling the Payload via Cookieless Session Rewriting
Classic ASP.NET supports an old feature for browsers that disabled cookies: **cookieless sessions**, where the session ID is embedded right inside the URL path, like `/(S(sessionid))/` or `/(X(...))/`. When IIS and ASP.NET's URL-rewriting modules process a cookieless token alongside the triple-dot traversal, path/query confusion carries the attacker's arbitrary text straight through the request pipeline as part of the resolved virtual/physical path context—bypassing standard static file filters.

### Step 3: Breaking Out of `VBCodeGenerator` `#ExternalSource` Directives
When ASP.NET compiles an `.aspx` page for the first time, its **`BuildManager`** invokes **`CodeDom`** to generate temporary C# or VB.NET source code, write it to disk, and compile it into an in-memory DLL. To map compiler errors back to the original `.aspx` file, the VB.NET generator (`VBCodeGenerator.GenerateLinePragmaStart`) wraps the file path inside a compiler directive:

```vb
#ExternalSource("C:\inetpub\wwwroot\...\attacker_payload.aspx", 1)
```

Because `VBCodeGenerator` did not properly sanitize or reject non-ASCII quotes and Unicode line terminators, sending **curly quotation marks** and **`U+2028` (Line Separator)** in the URL path breaks out of the quoted string inside `#ExternalSource("...")`. The attacker's remaining URL text is then interpreted as live **VB.NET code**—typically placed inside the page's `Shared Sub New()` type initializer so it executes **immediately when the class loads**, under the **`w3wp.exe`** worker process identity.

> **Why Microsoft's Patch Works:** In the December 8, 2026 `.NET Framework` updates (`System.Web.dll` / `System.dll`), Microsoft hardened `CodeDom.CodeLinePragma.SanitizePragmaFileName()` to reject unsafe characters and control/line-separator sequences outright instead of relying on loose filtering, and tightened path suffix checks.

---

## 3. Inside IIS2Bleed (`CVE-2026-145705`): From `HTTP.sys` Memory Leak to RCE

At first glance, **IIS2Bleed (`CVE-2026-145705`)** looks less severe on paper: Microsoft rated it **CVSS 7.5 (Information Disclosure)**. However, researchers at **Orca Security**, **HWG Sababa**, and **Equixly** demonstrated that in real-world ASP.NET environments, IIS2Bleed chains cleanly into **unauthenticated RCE**.

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig02-iis2bleed-official.avif" alt="Orca Security IIS2Bleed (CVE-2026-145705) official research visual" loading="lazy" />
  <figcaption>Figure 3 — Orca Security's research showing how IIS2Bleed (<code>CVE-2026-145705</code>) turns a kernel-mode <code>HTTP.sys</code> memory disclosure into unauthenticated RCE via leaked <code>machineKey</code> secrets. Source: <a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">orca.security</a>.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig04-iis2bleed-chain-en.svg" alt="Diagram of the IIS2Bleed (CVE-2026-145705) attack chain from HTTP/2 or HTTP/3 multipart range request to ViewState RCE" loading="lazy" />
  <figcaption>Figure 4 — The IIS2Bleed (<code>CVE-2026-145705</code>) escalation chain: an out-of-bounds read in <code>HTTP.sys</code> leaks cached <code>web.config</code> secrets, enabling forged ViewState deserialization RCE.</figcaption>
</figure>

1. **Triggering the Kernel Leak (`HTTP.sys`):** The flaw lives in the Windows kernel driver `HTTP.sys` and is **only reachable over HTTP/2 or HTTP/3** (HTTP/1.1 is unaffected). By sending crafted **multipart byte-range requests**, an attacker triggers an integer/bounds miscalculation (CWE-125 Out-of-Bounds Read) that returns adjacent kernel heap memory in the HTTP response.
2. **Harvesting `web.config` & `<machineKey>`:** Because `HTTP.sys` maintains a kernel-mode response and file cache, repeated range requests can bleed sensitive fragments of `web.config`—including database connection strings and the application's `<machineKey>` (`validationKey` and `decryptionKey`).
3. **Forging ViewState for RCE:** Classic ASP.NET WebForms uses `__VIEWSTATE` hidden form fields to preserve page state, protected by HMAC signing and encryption using the `<machineKey>`. Once an attacker holds the stolen `<machineKey>`, they can craft and sign a malicious serialized gadget payload (e.g., via standard ViewState deserialization techniques) and submit it to any `.aspx` endpoint—achieving full code execution inside `w3wp.exe`.

*(Note: A third vulnerability patched in the same week, **`CVE-2026-105519`** [CVSS 8.1, added to CISA's KEV catalog], is a path-equivalence flaw that lets unauthenticated attackers bypass `<authorization>` rules in apps using ASP.NET Forms authentication. Microsoft shipped an emergency out-of-band [OOB] update on **December 10, 2026** that fixes `CVE-2026-105519` and rolls up the December 8 `IIS2Bleed` fix—but **does not** replace the separate `.NET Framework` update needed for `NemesIIS`.)*

---

## 4. Public GitHub PoCs, Defensive Tools, and the Trojanized PoC Trap

Within days of disclosure, several GitHub repositories appeared referencing `CVE-2026-142748` and the December 2026 IIS flaws. Understanding what legitimate PoCs and defensive tools actually do—and how to spot malicious fakes—is essential for defenders.

### Legitimate Public PoCs & Defensive Repositories (Verified Contents)

- **`dinosn/CVE-2026-142748`** (`github.com/dinosn/CVE-2026-142748`): A clean, Python standard-library-only verification PoC (`poc.py`). Rather than executing arbitrary OS commands, it sends crafted `GET` requests targeting stock IIS/WinSxS `.aspx` pages and injects a benign `Shared Sub New` snippet that prints `NEMESIIS-RCE:<hostname>` and sets an `X-NemesIIS: <nonce>` response header. Its documented lab matrix confirms a crucial operational detail:
  - **Default stock sites** on Windows Server 2016, 2019, 2022, and 2025 are vulnerable out of the box.
  - Sites explicitly configured with `<httpRuntime targetFramework="4.8" />` (without legacy path handling), `<compilation defaultLanguage="c#" />`, `<compilation debug="true" />`, or Classic pipeline mode failed to execute the VB.NET pragma chain in lab tests—though **patching remains mandatory**, as variations may exist.
  - **End-of-Life OS Warning:** Windows Server 2012 R2 (and 2008 R2 / Windows 7 / 8.1) received **no official patches** from Microsoft, leaving legacy servers exposed via stock pages like RD Web Access or PowerShell Web Access.
- **`Lulztigre/nemesiis-CVE-2026-142748`** (`github.com/Lulztigre/nemesiis-CVE-2026-142748`): A Python PoC demonstrating both non-destructive vulnerability checks (`--check`) and full command execution (`--command`, passing commands via an `X-Cmd` header or `--inline` URL parameter, with `--winsxs` and `--depth` options) against stock WinSxS pages on `.NET Framework 4.x` with legacy path handling.
- **`axoncs/IIS2heal`** (`github.com/axoncs/IIS2heal`): An open-source defensive PowerShell remediation and hunting toolkit (`Secure-IISServer.ps1`) built specifically for the December 2026 IIS trio (`CVE-2026-142748`, `CVE-2026-145705`, and `CVE-2026-105519`). It includes read-only version verifiers (`Verify-CVE-*.ps1`), automated patch installers that download MSUs directly from the Microsoft Update Catalog with SHA-1 hash verification (`Remediate-CVE-*.ps1`), an IoC hunter (`Find-IISCompromise.ps1`), and a guided `<machineKey>` rotator (`Rotate-IISMachineKey.ps1`).

> [!WARNING]
> **Beware of Fake & Trojanized GitHub PoCs:** Whenever a CVSS 9.8 vulnerability hits the news, threat actors flood GitHub with fake `CVE-2026-142748` and `IIS2Bleed` PoC repositories. These traps hide **infostealers, Remote Access Trojans (RATs), or obfuscated PowerShell/Python droppers** inside "exploit" scripts or pre-compiled binaries. **Never** run an unverified PoC on your workstation, jump host, or production server. Always read every line of source code in an isolated sandbox first, or rely on vendor-verified detection signatures (such as Microsoft Defender or Corelight Suricata/Zeek rules).

### In-the-Wild Exploitation & Post-Exploitation (Huntress, Unit 42, Microsoft)
Telemetry from **Huntress**, **Palo Alto Networks Unit 42**, and **Microsoft** confirmed mass automated scanning within **24 to 48 hours** of the December 8 patch release:
- **Immediate Recon:** Compromised `w3wp.exe` worker processes spawning `cmd.exe` or PowerShell to run `whoami`, `ipconfig`, `tasklist`, and `netstat`.
- **Persistence & Ransomware:** Deployment of `.aspx` webshells, Cobalt Strike beacons, cryptominers, and **Mallox ransomware**.
- **Machine Key Theft:** Attackers actively exfiltrating `<machineKey>` values from `web.config`. **Applying the patch does NOT invalidate a stolen `machineKey`**—if your server was exposed unpatched, you must rotate all keys.

---

## 5. Remediation, Hardening & Incident Response Checklist

1. **Apply BOTH Patch Tracks:**
   - Install the **December 8, 2026 `.NET Framework` security update** (fixes **NemesIIS / `CVE-2026-142748`**). Note: On Windows Server 2016, check both the OS cumulative update and `.NET 4.8` update.
   - Install the **December 10, 2026 Out-of-Band Windows cumulative update** (fixes **`CVE-2026-105519`** and includes the December 8 **`HTTP.sys` / IIS2Bleed** fix).
2. **Reboot Every Patched Server:** Vulnerable `.NET` assemblies and the `HTTP.sys` kernel driver remain active in memory until Windows restarts.
3. **Rotate `<machineKey>` and Credentials:** If an IIS server was internet-facing and unpatched after December 8, assume `<machineKey>` and `web.config` connection strings may have been leaked via IIS2Bleed or stolen via NemesIIS. Rotate them immediately.
4. **Hunt for IoCs:**
   - Check process telemetry for `w3wp.exe` spawning `cmd.exe`, `powershell.exe`, `certutil.exe`, or discovery commands.
   - Inspect IIS logs for suspicious `...` (triple-dot) segments, `/(S(...))/` or `/(X(...))/` cookieless patterns, unusual `U+2028` / encoded quote sequences, or spikes in HTTP/2–HTTP/3 `Range:` multipart requests.
   - Audit web roots and `C:\Windows\Microsoft.NET\Framework64\v4.0.30319\Temporary ASP.NET Files\` for unauthorized webshells or newly modified `.aspx` / `.ashx` files.

---

## 6. Comprehensive Terminology Glossary

To make sure every reader—from junior developers to seasoned sysadmins—can navigate advisories and incident reports with confidence, here is a complete glossary of every key term in this crisis:

| Term | Plain-Language Explanation & Technical Role |
| :--- | :--- |
| **IIS (Internet Information Services)** | Microsoft's built-in Windows web server software that receives HTTP/HTTPS traffic and hosts websites and web applications. |
| **`w3wp.exe` (Worker Process / AppPool)** | The Windows background process (`IIS Worker Process`) that actually runs your web application's code inside an isolated **Application Pool (AppPool)**. Any RCE via NemesIIS or ViewState executes under this process's permissions. |
| **Classic ASP.NET vs. ASP.NET Core** | **Classic ASP.NET** runs on the legacy Windows-only **.NET Framework** (3.5, 4.6.2–4.8.1) and uses `System.Web.dll` and `CodeDom`. **ASP.NET Core** is the modern, cross-platform rewrite—it **does not** use `CodeDom` or legacy `System.Web` path normalization, so it is **unaffected by NemesIIS**. |
| **Dynamic Runtime Compilation & `CodeDom`** | Classic ASP.NET's ability to automatically convert `.aspx` templates into C# or VB.NET source files on the fly using `BuildManager` and **`CodeDom`** (Code Document Object Model), compiling them into temporary DLLs. |
| **Compiler Directive (`#ExternalSource`)** | Special metadata instructions embedded in generated source code (e.g., `#ExternalSource("path", line)`) that tell the VB.NET compiler which original file and line number to report if an error occurs. |
| **Path Normalization & Triple-Dot (`...`)** | The process of cleaning up a URL path (like resolving `..` parent folders) before checking permissions. Legacy `.NET` path handling mishandles triple-dot (`...`) sequences, letting attackers escape the web root into `C:\Windows\WinSxS\`. |
| **Cookieless Sessions (`/(S(...))/`)** | A legacy ASP.NET feature that stores a user's session ID inside the URL path (`/(S(...))/` or `/(X(...))/`) instead of a browser cookie. Its URL-rewriting behavior helps smuggle NemesIIS payloads past security checks. |
| **Pre-Authentication RCE & CWE-94 & CVSS 9.8** | **Pre-Auth RCE** means an attacker can run arbitrary code on a server *without logging in*. **CWE-94** is the official weakness ID for *Code Injection*. **CVSS 9.8** (out of 10) is a near-maximum severity score for network-reachable, zero-auth, zero-interaction RCE. |
| **`HTTP.sys` (Kernel-Mode Driver)** | The core Windows kernel driver that sits in front of IIS, parses incoming HTTP/1.1, HTTP/2, and HTTP/3 connections, and caches responses in kernel memory for speed. |
| **Out-of-Bounds Read (`CWE-125`)** | A memory bug where software reads past the end of its assigned buffer into neighboring memory. In **IIS2Bleed (`CVE-2026-145705`)**, this leaks adjacent kernel heap data. |
| **HTTP/2 & HTTP/3 Multipart Byte-Range** | A legitimate HTTP feature allowing clients to request multiple non-contiguous slices of a file in one request (e.g., bytes `0-100, 200-300`). Crafted range counts trigger the `HTTP.sys` out-of-bounds read. |
| **`web.config` & `<machineKey>`** | `web.config` is the XML configuration file for an ASP.NET app (holding DB passwords, auth rules, etc.). `<machineKey>` holds the cryptographic keys used to sign and encrypt session cookies and ViewState. |
| **ViewState Deserialization RCE** | Classic ASP.NET WebForms stores page state in a hidden `__VIEWSTATE` field. If an attacker steals the `<machineKey>`, they can sign a malicious serialized object that executes code when the server unpacks it. |
| **PoC vs. PWN / Weaponized Exploit** | A **PoC (Proof of Concept)** safely demonstrates that a bug exists (e.g., printing a hostname). A **PWN / Weaponized Exploit** turns that bug into an attack tool that drops malware, steals keys, or opens a reverse shell. |
| **Webshell & IoC** | A **Webshell** is a malicious script (e.g., `.aspx`) hidden on a web server to give attackers persistent remote control. An **IoC (Indicator of Compromise)** is forensic evidence of an intrusion (suspicious logs, files, or `w3wp.exe` child processes). |

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED SOURCES & REPOSITORIES</span> <a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">NemesIIS: Pre-Authentication Remote Code Execution in Microsoft IIS and ASP.NET Framework</a> · <a href="https://www.huntress.com/blog/nemesiis-exploitation-iis-aspnet" target="_blank" rel="noopener noreferrer">Exploitation of NemesIIS (CVE-2026-142748) Targets IIS Servers Running ASP.NET</a> · <a href="https://unit42.paloaltonetworks.com/nemesiis-cve-2026-142748/" target="_blank" rel="noopener noreferrer">NemesIIS: Critical Unauthenticated Vulnerabilities in Microsoft IIS, ASP.NET Actively Exploited (Updated Dec 12)</a> · <a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">IIS2Bleed CVE-2026-145705: HTTP.sys Leak to RCE</a> · <a href="https://www.microsoft.com/en-us/security/blog/2026/12/11/critical-asp-net-iis-vulnerabilities-exploitation-mitigation-microsoft-defender-guidance/" target="_blank" rel="noopener noreferrer">Critical ASP.NET and IIS vulnerabilities: Exploitation, mitigation, and Microsoft guidance</a> · <a href="https://github.com/dinosn/CVE-2026-142748" target="_blank" rel="noopener noreferrer">dinosn/CVE-2026-142748</a> · <a href="https://github.com/Lulztigre/nemesiis-CVE-2026-142748" target="_blank" rel="noopener noreferrer">Lulztigre/nemesiis-CVE-2026-142748</a> · <a href="https://github.com/axoncs/IIS2heal" target="_blank" rel="noopener noreferrer">axoncs/IIS2heal</a></p>
