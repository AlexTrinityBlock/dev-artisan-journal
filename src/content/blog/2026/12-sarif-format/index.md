---
title: "SARIF v2.1.0 Explained: The Universal Language of Static Analysis Results"
description: "A practical engineering guide to OASIS SARIF v2.1.0 Plus Errata 01: core object model, minimal valid JSON, GitHub Code Scanning limits and security-severity mapping, ecosystem tools, and seven common pitfalls."
pubDate: 2026-12-29T06:40:00+01:00
category: "Security"
tags: ["SARIF", "SAST", "OASIS", "AppSec", "GitHub Code Scanning", "JSON"]
keywords: ["SARIF", "SARIF v2.1.0", "Static Analysis Results Interchange Format", "OASIS Standard", "Errata 01", "SAST", "AppSec", "DevSecOps", "GitHub Code Scanning", "security-severity", "partialFingerprints", "sarifLog", "reportingDescriptor", "physicalLocation", "Opengrep", "Semgrep", "CodeQL", "Trivy", "Gitleaks", "VS Code SARIF Viewer", "Sarif.Multitool", "sarif-tools", "Azure DevOps AdvancedSecurity-Publish", "GitLab SAST", "JSON Schema"]
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for SARIF v2.1.0 illustrating standardized static analysis results interchange across security scanners and CI/CD platforms"
readTime: "10 min read"
featured: false
author: "Alex.Hsiao"
---

# SARIF v2.1.0 Explained: The Universal Language of Static Analysis Results

Run five static analysis tools (programs that inspect your source code without running it to spot bugs and security risks) against the same repository and you will usually get five incompatible outputs: one prints ANSI-colored lines (terminal color codes) to stdout (standard output), another exports a brittle CSV (comma-separated values), a third emits nested custom JSON (JavaScript Object Notation) with zero-based offsets, and two disagree on what "high severity" means. Building CI/CD (Continuous Integration / Continuous Delivery) gates or unified dashboards on top of that tower of Babel quickly turns application security into fragile glue-code maintenance.

**SARIF (Static Analysis Results Interchange Format) Version 2.1.0** solves that problem at the format layer. Think of it like a **standardized medical lab report form** (such as a blood test sheet): whether a hospital runs Machine A or Machine B, every doctor can read the exact same fields instead of deciphering eight different handwritten notes. Standardized by **OASIS** (Organization for the Advancement of Structured Information Standards), SARIF defines a single, JSON-based interchange format so any scanner—whether a SAST (Static Application Security Testing) engine, secrets detector, container scanner, or linter—can emit findings that **GitHub Code Scanning**, **Azure DevOps**, **GitLab SAST workflows**, and **VS Code** immediately understand without per-tool parsers. If you already run tools like [Opengrep in our companion SAST guide](/blog/2026/12-opengrep-sast/), `--sarif` is the bridge that turns local CLI (Command-Line Interface) output into tracked pull-request alerts.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF v2.1.0 Errata 01 JSON Schema</a> · <a href="https://github.com/oasis-tcs/sarif-spec" target="_blank" rel="noopener noreferrer">oasis-tcs/sarif-spec</a> · <a href="https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support" target="_blank" rel="noopener noreferrer">SARIF support for code scanning (GitHub Docs)</a> · <a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a>.</p>

<figure class="mfig"><div style="background:#ffffff;border:1px solid #d4d7dc;border-radius:6px;padding:18px 28px;display:flex;align-items:center;justify-content:center;gap:20px;flex-wrap:wrap;"><img src="/images/sarif-format/official-oasis-logo.avif" alt="Official OASIS logo badge for the SARIF v2.1.0 Standard" width="240" height="66" loading="lazy" /></div><figcaption><strong>OASIS Standard Identity.</strong> SARIF v2.1.0 is governed by the OASIS SARIF Technical Committee (chairs David Keaton and Luke Cartey; editors Michael C. Fanning and Laurence J. Golding). Source: <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">OASIS SARIF v2.1.0 Plus Errata 01</a>.</figcaption></figure>

> **At a Glance (OASIS SARIF v2.1.0 Specification):**
> - **Official Standard:** **Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01** — think of it as the **official national building code plus its updated typo and clarification sheet**, keeping everyone aligned without rewriting the whole rulebook.
> - **Publication Timeline:** OASIS Standard published **27 March 2020** · Errata 01 approved **28 August 2023**
> - **Technical Committee:** OASIS SARIF TC (Technical Committee) — Chairs: **David Keaton**, **Luke Cartey** · Editors: **Michael C. Fanning**, **Laurence J. Golding**
> - **Wire Format:** **UTF-8** (standard Unicode text encoding) **JSON** validated by the official [`sarif-schema-2.1.0.json`](https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json) (also mirrored on [SchemaStore](https://json.schemastore.org/sarif-2.1.0.json)). That JSON Schema (`$schema`) acts like a **fill-in-the-blank checklist or blueprint** so machines can catch typos and missing fields before you ever upload a file.
> - **Default Extension:** `.sarif` (or `.sarif.json`)

---

## 1. Why Teams Need SARIF (Format Comparison)

Plain text is great for a human squinting at a terminal, and terrible for automation. Before adopting SARIF, engineering teams typically pass findings between tools using one of three ad-hoc approaches—each of which breaks down as soon as you add a second scanner, multi-line taint traces (tracking untrusted data from input to dangerous function), or alert deduplication across commits.

| Dimension | Plain Text / `stdout` | CSV Export | Custom Tool JSON | **SARIF v2.1.0** |
| :--- | :--- | :--- | :--- | :--- |
| **Schema Standardization** | None (free-form) | Columns vary by tool | Proprietary per vendor | **OASIS Standard** + JSON Schema |
| **Exact Code Location** | Regex-parsed line numbers | Flat line/column fields | Inconsistent (0- vs 1-based) | **1-based** `region` + URI (Uniform Resource Identifier) + snippet |
| **Data-Flow / Taint Traces** | Almost impossible | Not representable | Tool-specific nesting | Native `codeFlows` / `threadFlows` |
| **Alert Deduplication** | Line-shift breakage | Fragile string hashing | Rarely standardized | `partialFingerprints` & `fingerprints` |
| **Rule Metadata Separation** | Repeated on every line | Duplicated per row | Often mixed into results | Normalized in `tool.driver.rules[]` |
| **CI/CD & IDE (Integrated Development Environment) Ecosystem** | Terminal viewing only | Spreadsheets | Custom adapter per tool | **GitHub, Azure DevOps, GitLab, VS Code** |

The core design insight of SARIF is **normalization**—separating `rules[]` from `results[]`. Imagine **printing the traffic-law handbook once at the front of the report, and having each speeding ticket simply cite "Rule #42" instead of reprinting the entire law every time**. In SARIF, rule descriptions, help text, and severity tags live once in `run.tool.driver.rules[]`, while each finding in `run.results[]` simply points back by `ruleId` and `ruleIndex`. That keeps files compact even when a rule fires hundreds of times across a monorepo.

And when a security bug involves user input flowing across multiple files or functions, SARIF's native `codeFlows[]` and `threadFlows[]` show **the full breadcrumb trail from where a muddy shoe entered the hallway all the way to the living-room rug**—not just the final footprint where the crash or exploit happens.

---

## 2. Core Object Model & Anatomy

Every valid SARIF 2.1.0 document is a tree rooted at a single `sarifLog` object. Understanding six core objects is enough to read, generate, or debug almost any SARIF file you encounter in production.

<figure class="mfig"><img src="/images/sarif-format/fig01-sarif-object-model.svg" alt="SARIF v2.1.0 core object hierarchy from sarifLog through run, tool.driver, reportingDescriptor rules, result, and 1-based physicalLocation" width="960" height="460" loading="lazy" /><figcaption><strong>SARIF v2.1.0 Core Object Model.</strong> A single <code>sarifLog</code> wraps one or more <code>run</code> objects, separating tool metadata and rule definitions (<code>reportingDescriptor</code>) from individual findings (<code>result</code>) and their 1-based source locations (<code>physicalLocation</code>).</figcaption></figure>

| Object / Path | Required? | Purpose & Key Properties |
| :--- | :--- | :--- |
| **`sarifLog`** (root) | Yes | Top-level envelope declaring `version` (`"2.1.0"`), optional `$schema`, and the `runs` array. |
| **`run`** (`runs[]`) | Yes | Represents one invocation of one analysis tool; holds `tool`, `results[]`, and optional `invocations[]` or `artifacts[]`. |
| **`run.tool.driver`** | Yes | Identifies the primary analyzer (`name`, `informationUri`, `version` / `semanticVersion`) and its `rules[]` catalog. |
| **`reportingDescriptor`** (`rules[]`) | Recommended | Defines each rule once: `id`, `name`, `shortDescription`, `fullDescription`, `helpUri`, `defaultConfiguration`, and `properties` (such as `security-severity` and `tags`). |
| **`result`** (`results[]`) | Yes | One finding emitted during the run: `ruleId`, `level` (`error`, `warning`, `note`, `none`), `message.text`, `locations[]`, and `partialFingerprints`. |
| **`locations[].physicalLocation`** | Recommended | Pinpoints where the finding occurred using `artifactLocation.uri` (forward slashes) and a **1-based** `region` (`startLine`, `startColumn`, `endLine`, `endColumn`, optional `snippet`). |

> **Important indexing rule:** In SARIF v2.1.0, `region.startLine`, `startColumn`, `endLine`, and `endColumn` are all **1-based** positive integers (`minimum: 1`). Count them **like floors in a normal building—1st floor, 2nd floor—rather than programmers' 0th-floor array counting**. If your custom script wraps a compiler or AST (Abstract Syntax Tree) parser that emits 0-based line or column numbers, you must add `1` before writing the SARIF file.

---

## 3. A Valid Minimal SARIF 2.1.0 Example

Below is a minimal, schema-valid SARIF 2.1.0 payload modeled after **[Opengrep](/blog/2026/12-opengrep-sast/)** reporting a critical dynamic code execution finding (`python.lang.security.audit.exec-detected`). Notice four practical details: rule metadata lives once in `driver.rules[]` (the handbook, tagged with **CWE** — Common Weakness Enumeration, a standard catalog of weakness IDs), `security-severity` is encoded as a **string** (`"9.1"`), `partialFingerprints` acts like a **permanent ID sticker** for the bug (so if you add 10 blank lines above it, the dashboard still recognizes it as the same old issue instead of panicking about a "brand-new" alert), and `region` uses **1-based** coordinates.

```json
{
  "$schema": "https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json",
  "version": "2.1.0",
  "runs": [
    {
      "tool": {
        "driver": {
          "name": "Opengrep",
          "informationUri": "https://opengrep.dev/",
          "rules": [
            {
              "id": "python.lang.security.audit.exec-detected",
              "name": "ExecDetected",
              "shortDescription": {
                "text": "Detected the use of exec() with potentially untrusted input."
              },
              "defaultConfiguration": {
                "level": "error"
              },
              "properties": {
                "tags": ["security", "external/cwe/cwe-095"],
                "security-severity": "9.1"
              }
            }
          ]
        }
      },
      "results": [
        {
          "ruleId": "python.lang.security.audit.exec-detected",
          "level": "error",
          "message": {
            "text": "Avoid passing dynamic input to exec(); use a safe allowlist or structured parser."
          },
          "locations": [
            {
              "physicalLocation": {
                "artifactLocation": {
                  "uri": "src/app/runner.py"
                },
                "region": {
                  "startLine": 42,
                  "startColumn": 5,
                  "endLine": 42,
                  "endColumn": 24,
                  "snippet": {
                    "text": "exec(user_expr)"
                  }
                }
              }
            }
          ],
          "partialFingerprints": {
            "primaryLocationLineHash": "9f86d081884c7d659a2feaa0c55ad015"
          }
        }
      ]
    }
  ]
}
```

If you need to inspect or triage a file like this locally before pushing a branch, open it in the official **VS Code SARIF Viewer** extension (`MS-SarifVSCode.sarif-viewer`) to jump straight from the results panel to line 42 in your editor.

<figure class="mfig"><img src="/images/sarif-format/official-vscode-sarif-hero.avif" alt="Official VS Code SARIF Viewer screenshot showing grouped static analysis findings linked directly to source code lines" width="1200" height="710" loading="lazy" /><figcaption><strong>Local Triage in VS Code.</strong> The official <a href="https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer" target="_blank" rel="noopener noreferrer">SARIF Viewer</a> extension renders rule descriptions, severity levels, locations, and call-stack flows directly inside Visual Studio Code. Source: <a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a>.</figcaption></figure>

---

## 4. The SARIF Ecosystem Pipeline

Because SARIF decouples **producers** (scanners) from **consumers** (platforms, viewers, and validators)—much like a standard wall outlet lets you plug in any appliance without rewiring the house—teams can swap or layer security scanners without rewriting downstream CI/CD integrations.

<figure class="mfig"><img src="/images/sarif-format/fig02-sarif-ecosystem-pipeline.svg" alt="SARIF ecosystem pipeline connecting producers like Opengrep, CodeQL, Trivy, and Gitleaks through schema validators to consumers like GitHub Code Scanning, GitLab, Azure DevOps, and VS Code" width="960" height="400" loading="lazy" /><figcaption><strong>End-to-End SARIF Pipeline.</strong> Scanners emit standardized <code>.sarif</code> artifacts that pass through validators/SDKs before feeding code-hosting security tabs and developer IDEs.</figcaption></figure>

| Stage | Representative Tools | Role in Workflow |
| :--- | :--- | :--- |
| **Producers (Scanners)** | **[Opengrep](/blog/2026/12-opengrep-sast/)** (`--sarif`), **Semgrep**, **CodeQL**, **Trivy**, **Gitleaks**, **Bandit**, **Checkov**, **ESLint** | Execute SAST, SCA (Software Composition Analysis, dependency scanning), container, IaC (Infrastructure as Code), or secret scanning and emit `.sarif` output. |
| **Validators & SDKs (Software Development Kits)** | **[`microsoft/sarif-sdk`](https://github.com/microsoft/sarif-sdk)** (`Sarif.Multitool`), **[`microsoft/sarif-tools`](https://github.com/microsoft/sarif-tools)** | Validate against the OASIS schema, merge runs, transform SARIF v1/v2, or render HTML/CSV summaries. |
| **CI/CD Consumers** | **[GitHub Code Scanning](https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support)** ([`github/codeql-action`](https://github.com/github/codeql-action)), **[GitLab SAST workflows](https://docs.gitlab.com/user/application_security/sast/)**, **[Azure DevOps `AdvancedSecurity-Publish@1`](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/advanced-security-publish-v1?view=azure-pipelines)** | Ingest SARIF files during CI runs, deduplicate alerts, annotate pull requests, and enforce merge policies. |
| **Viewers (IDEs)** | **[VS Code SARIF Viewer](https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer)** (`MS-SarifVSCode.sarif-viewer`) | Interactive local review of rules, severities, and multi-step `codeFlows` inside the editor. |

In GitHub Actions, uploading a generated `.sarif` file uses the `upload-sarif` action inside [`github/codeql-action`](https://github.com/github/codeql-action):

```yaml
- name: Upload SARIF results to GitHub Code Scanning
  uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: results.sarif
```

---

## 5. GitHub Code Scanning Official Limits & `security-severity`

GitHub Code Scanning is the highest-volume consumer of SARIF v2.1.0 files in the wild, and it enforces **explicit ingestion limits** as well as a **numeric string scale** for `security-severity`. Picture the upload limit like **a courier box weighed *after* vacuum-packing**: GitHub checks the compressed (gzipped) size rather than the raw text size, and **if you cram in 25,000 slips, the front desk only keeps the 5,000 most urgent ones**. Exceeding a hard limit either rejects the upload or silently truncates lower-severity findings.

<figure class="mfig"><img src="/images/sarif-format/fig03-github-limits-severity.svg" alt="Chart of GitHub Code Scanning SARIF ingestion limits and the security-severity string mapping from None 0.0 to Critical above 9.0" width="960" height="400" loading="lazy" /><figcaption><strong>GitHub Code Scanning Guardrails.</strong> Ingestion caps protect platform processing budgets, while <code>properties["security-severity"]</code> maps string CVSS-like scores (Common Vulnerability Scoring System) to Critical, High, Medium, Low, and None labels.</figcaption></figure>

### Official Ingestion Limits

| SARIF Limit Category | Official Maximum | Behavior When Exceeded |
| :--- | :--- | :--- |
| **Gzipped file upload size** | **10 MB** | Upload rejected (compresses JSON before checking) |
| **Runs per file** | **20** | Upload rejected / extra runs not processed |
| **Results per run** | **25,000** | Truncated to top **5,000** results by severity |
| **Rules per run** | **25,000** | Exceeding limit causes rejection |
| **Tool extensions per run** | **100** | Exceeding limit causes rejection |
| **Thread Flow Locations per result** | **10,000** | Truncated to **1,000** |
| **Locations per result** | **1,000** | Truncated to **100** |
| **Tags per rule** | **20** | Truncated to **10** |
| **Alert limit per repository** | **1,000,000** | Repository alert cap |

### `security-severity` String Mapping

When a rule represents a security vulnerability, GitHub checks `rule.properties["security-severity"]` (a **string** representing a decimal score) to display the security severity badge and filter alerts. If SARIF's `level` (`error`, `warning`, `note`) is a general warning sign saying **"Caution"**, think of `security-severity` as a **numeric earthquake magnitude or danger meter from `"0.1"` to `"10.0"`** (with `"0.0"` meaning None):

| Severity Label | `security-severity` Range (String) | Example Value |
| :--- | :--- | :--- |
| **Critical** | **`> 9.0`** | `"9.1"`, `"9.8"` |
| **High** | **`7.0–8.9`** | `"7.5"`, `"8.8"` |
| **Medium** | **`4.0–6.9`** | `"5.3"`, `"6.4"` |
| **Low** | **`0.1–3.9`** | `"2.1"`, `"3.7"` |
| **None** | **`0.0`** | `"0.0"` |

*(Reference: [SARIF support for code scanning — GitHub Docs](https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support) and [Uploading a SARIF file to GitHub](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/integrate-with-existing-tools/upload-sarif-file).)*

---

## 6. Seven Common Pitfalls & Misconceptions

Most broken SARIF uploads come down to a small set of recurring mistakes. Checking these seven items before shipping a custom converter or CI pipeline saves hours of debugging:

1. **0-based vs. 1-based line and column numbers:** SARIF `region` fields (`startLine`, `startColumn`, `endLine`, `endColumn`) are strictly **1-based**—like normal building floors (1st floor, 2nd floor), not 0th-floor array indices. Feeding 0-based AST offsets shifts every editor highlight off by one—or fails schema validation on line `0`.
2. **Missing `partialFingerprints` causes alert churn:** Think of `partialFingerprints` as a **permanent ID sticker** on each bug. Without it, adding 10 blank lines above a vulnerable function can cause GitHub Code Scanning to close the old alert and open a duplicate "new" alert, resetting triage history.
3. **Windows backslashes in `artifactLocation.uri`:** URIs must use **forward slashes** (`/`) relative to the repository root (for example, `src/app/runner.py`), never `src\app\runner.py`. Backslashes prevent platforms from linking alerts to pull-request diffs.
4. **Confusing raw file size with the 10 MB gzipped limit:** GitHub enforces its **10 MB** upload cap like a **courier box weighed *after* vacuum-packing**—it measures the **gzipped** payload, not the uncompressed JSON file size. A 45 MB repetitive JSON file often compresses well under 10 MB, though you should still watch the 25,000 results-per-run cap (beyond which GitHub only keeps the top 5,000 most urgent ones).
5. **Passing a JSON number instead of a string for `security-severity`:** GitHub expects `"security-severity": "9.1"`, **not** `"security-severity": 9.1`. Passing an unquoted float can cause the consumer to ignore the security score entirely.
6. **Leaving empty required strings:** Fields such as `message.text`, `ruleId`, or `tool.driver.name` must be non-empty strings. Emitting `""` as a placeholder fails strict schema validation or ingestion.
7. **Confusing `level` with `security-severity`:** In SARIF, `level` (`error`, `warning`, `note`, `none`) is a general warning sign saying **"Caution"** (diagnostic severity, like a compiler error vs. hint), while `properties["security-severity"]` is the **numeric earthquake magnitude / danger meter** (`0.0`–`10.0`). A rule can emit `level: "error"` without being labeled Critical unless `security-severity` is explicitly set above `9.0`.

---

## 7. Quick Verification Checklist

Before integrating a new scanner into CI/CD, run a quick sanity check on a sample `.sarif` file:

- Confirm `"version": "2.1.0"` and valid UTF-8 encoding.
- Validate against [`sarif-schema-2.1.0.json`](https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json) or run `Sarif.Multitool` from [`microsoft/sarif-sdk`](https://github.com/microsoft/sarif-sdk).
- Check that every `result.ruleId` matches an entry in `run.tool.driver.rules[]` (with `security-severity` formatted as a string if security alerts are expected).
- Verify `artifactLocation.uri` uses forward slashes and `region` values are 1-based.
- Inspect the gzipped size (`gzip -c results.sarif | wc -c`) and total counts against GitHub's limits (10 MB gzipped, 20 runs, 25,000 results/rules per run).

<p class="mfig-source-note"><strong>Complete Primary Sources:</strong><br /><a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Plus Errata 01 (Complete)</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 Errata 01</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html" target="_blank" rel="noopener noreferrer">Static Analysis Results Interchange Format (SARIF) Version 2.1.0 OASIS Standard (27 March 2020)</a> · <a href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF v2.1.0 Errata 01 JSON Schema (OASIS)</a> · <a href="https://json.schemastore.org/sarif-2.1.0.json" target="_blank" rel="noopener noreferrer">SARIF 2.1.0 JSON Schema (SchemaStore)</a> · <a href="https://github.com/oasis-tcs/sarif-spec" target="_blank" rel="noopener noreferrer">oasis-tcs/sarif-spec</a> · <a href="https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/sarif-support" target="_blank" rel="noopener noreferrer">SARIF support for code scanning (GitHub Docs)</a> · <a href="https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/integrate-with-existing-tools/upload-sarif-file" target="_blank" rel="noopener noreferrer">Uploading a SARIF file to GitHub (GitHub Docs)</a> · <a href="https://github.com/github/codeql-action" target="_blank" rel="noopener noreferrer">github/codeql-action</a> · <a href="https://github.com/microsoft/sarif-vscode-extension" target="_blank" rel="noopener noreferrer">microsoft/sarif-vscode-extension</a> · <a href="https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer" target="_blank" rel="noopener noreferrer">SARIF Viewer — Visual Studio Marketplace</a> · <a href="https://github.com/microsoft/sarif-sdk" target="_blank" rel="noopener noreferrer">microsoft/sarif-sdk</a> · <a href="https://github.com/microsoft/sarif-tools" target="_blank" rel="noopener noreferrer">microsoft/sarif-tools</a> · <a href="https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/advanced-security-publish-v1?view=azure-pipelines" target="_blank" rel="noopener noreferrer">AdvancedSecurity-Publish@1 (Azure DevOps)</a> · <a href="https://docs.gitlab.com/user/application_security/sast/" target="_blank" rel="noopener noreferrer">Static Application Security Testing (SAST) — GitLab Docs</a>.</p>
