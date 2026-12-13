---
title: "CycloneDX VEX Explained: Eliminating SBOM Alert Fatigue with Machine-Readable Exploitability Triage"
description: "A practical engineering guide to OWASP CycloneDX VEX (Vulnerability Exploitability eXchange): how VEX complements SBOMs and VDRs, the 6 analysis states and 9 justifications in CycloneDX 1.6/1.7, decoupled BOM-Link (urn:cdx) architecture, valid JSON examples, and comparison with OpenVEX and CSAF."
pubDate: 2026-12-06T10:02:01+01:00
category: "Security"
tags: ["CycloneDX", "VEX", "SBOM", "Supply Chain Security", "Vulnerability Management", "OWASP", "DevSecOps"]
keywords: ["CycloneDX VEX", "OWASP CycloneDX 1.7", "SBOM", "BOM-Link urn:cdx", "OpenVEX", "CSAF", "Software Supply Chain Security", "DevSecOps", "Vulnerability Management", "Security Architect"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for CycloneDX VEX featuring the official CycloneDX logo, OWASP Authoritative Guide to SBOM thumbnail, and BOM-Link exploitability summary"
---

# CycloneDX VEX Explained: Eliminating SBOM Alert Fatigue with Machine-Readable Exploitability Triage

Generating a Software Bill of Materials (SBOM) is now table stakes for modern software delivery, yet publishing an inventory of every library, container layer, and transitive dependency quickly creates a second operational crisis: **SBOM alert fatigue**. When an enterprise scanner ingests a 400-component SBOM and matches Package URLs (PURLs) or CPEs against the NVD, it routinely flags dozens of CVEs that cannot actually be triggered in production—because the vulnerable function is never compiled, never called, or blocked by runtime controls. **OWASP CycloneDX VEX (Vulnerability Exploitability eXchange)** solves this gap by giving producers and security teams a standardized, machine-readable security advisory format to assert whether a known vulnerability in a component is *actually exploitable*, *not affected* (and why), *resolved*, or *under investigation*, without mutating the underlying signed SBOM.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://cyclonedx.org/capabilities/vex/" target="_blank" rel="noopener noreferrer">CycloneDX VEX Capability</a> · <a href="https://cyclonedx.org/capabilities/vdr/" target="_blank" rel="noopener noreferrer">CycloneDX VDR Capability</a> · <a href="https://cyclonedx.org/capabilities/bomlink/" target="_blank" rel="noopener noreferrer">CycloneDX BOM-Link Capability</a> · <a href="https://cyclonedx.org/docs/1.6/json/" target="_blank" rel="noopener noreferrer">CycloneDX 1.6 JSON Reference</a> · <a href="https://owasp.github.io/blog/2023/02/07/vdr-vex-comparison" target="_blank" rel="noopener noreferrer">VDR vs VEX Comparison</a> · <a href="https://www.cisa.gov/resources-tools/resources/minimum-requirements-vulnerability-exploitability-exchange-vex" target="_blank" rel="noopener noreferrer">Minimum Requirements for Vulnerability Exploitability eXchange (VEX)</a> · <a href="https://github.com/CycloneDX/bom-examples/tree/master/VEX" target="_blank" rel="noopener noreferrer">CycloneDX VEX Examples</a></p>

---

## 1. Why SBOMs Alone Trigger Alert Fatigue—and What VEX Solves

An SBOM answers one question: *what is inside this software artifact?* It lists components, versions, licenses, cryptographic hashes, and dependency relationships. What an SBOM does **not** answer is whether a vulnerability in one of those components actually poses a risk in the context of the assembled product.

In real-world builds, presence does not imply exploitability for several common reasons:

- **Dead or uncompiled code:** A C/C++ or Go dependency is listed in the manifest, but the vulnerable source file or symbol is stripped at compile time.
- **Unreachable call paths:** A transitive library (for example, a parser utility inside an SDK) is shipped on disk, yet the application never invokes the vulnerable API.
- **Configuration and environment guards:** Exploitation requires an optional feature flag, legacy protocol, or OS-specific privilege that is disabled in the shipped deployment.
- **Compensating controls:** Compiler hardening, WAF/perimeter rules, or runtime sandboxing prevent the vulnerability from being reached or leveraged.

Without a machine-readable channel to communicate these findings, every downstream consumer running Trivy, Grype, Dependency-Track, or Snyk re-discovers the same non-exploitable CVEs independently and files duplicate triage tickets back to the vendor. **VEX** acts as a negative-advisory companion to the SBOM: it lets the software producer (or an authorized PSIRT/AppSec team) publish signed, structured assertions that separate *present* vulnerabilities from *exploitable* ones.

CycloneDX models vulnerability data as a first-class top-level object alongside `metadata`, `components`, `services`, and `dependencies` rather than bolting on a separate proprietary format:

<figure class="fig">
  <img src="/images/cyclonedx-vex/fig01-object-type-overview.avif" alt="CycloneDX object model overview showing top-level sections: Metadata, Components, Services, Dependencies, Compositions, Vulnerabilities, Formulation, Annotations, Definitions, Declarations, and Citations" width="1200" height="150" loading="lazy" />
  <figcaption>Figure 1 — Top-level CycloneDX object types. The <code>vulnerabilities</code> array sits as a peer to <code>components</code> and <code>dependencies</code>, enabling both embedded SBOM+VEX documents and standalone VEX advisories. Source: OWASP CycloneDX official documentation.</figcaption>
</figure>

---

## 2. VEX vs. VDR in CycloneDX: Negative Advisories vs. Complete Disclosure

Engineers adopting CycloneDX often encounter two closely related acronyms: **VDR (Vulnerability Disclosure Report)** and **VEX (Vulnerability Exploitability eXchange)**. Both use the exact same `vulnerabilities[]` schema in CycloneDX, but they serve different compliance and operational purposes.

As outlined in the OWASP [VDR vs VEX Comparison](https://owasp.github.io/blog/2023/02/07/vdr-vex-comparison) and the [CycloneDX VDR Capability](https://cyclonedx.org/capabilities/vdr/) documentation:

- **VDR (Vulnerability Disclosure Report):** Designed for **complete vulnerability disclosure** aligned with **NIST SP 800-161** and **ISO/IEC 29147**. A VDR aims to communicate *all* known and previously unknown vulnerabilities affecting a product—including CVSS/EPSS risk ratings, advisories, CWEs, proof-of-concept details, and remediation guidance—whether they are exploitable or not.
- **VEX (Vulnerability Exploitability eXchange):** A **focused, lightweight exploitability assertion** (often called a *negative advisory* when confirming `not_affected`). VEX does not need to enumerate every historical vulnerability or attach full CVSS vectors; its primary job is to state the **status** of specific vulnerabilities relative to specific components and provide a **justification** when a product is not affected.

| Dimension | CycloneDX VEX | CycloneDX VDR |
|---|---|---|
| **Primary Goal** | Communicate exploitability status to suppress false-positive SBOM alerts | Complete vulnerability disclosure & risk transparency |
| **Standards Alignment** | CISA Minimum Requirements for VEX | NIST SP 800-161, ISO/IEC 29147 |
| **Scope of CVEs** | Targeted subset (typically contested or high-signal CVEs) | Comprehensive list of known & newly disclosed vulnerabilities |
| **Core Fields Used** | `id`, `analysis.state`, `analysis.justification`, `analysis.response`, `affects` | Full `vulnerabilities[]` model: `ratings`, `cwes`, `advisories`, `proofOfConcept`, `recommendation`, `analysis` |
| **Typical Producer** | Product PSIRT, AppSec, or upstream maintainer | Vendor security team fulfilling federal/regulated procurement |

Inside CycloneDX, the `vulnerabilities[]` object model supports both workflows cleanly through ten structured sub-blocks—from `Details`, `Source`, `Advisories`, and `Risk Ratings` to `Exploitability (VEX)`, `Evidence`, `Targets Affected`, `Version Ranges`, `Proof of Concept`, and `Recommendations`.

<figure class="fig">
  <img src="/images/cyclonedx-vex/fig02-vulnerabilities-model.avif" alt="CycloneDX Vulnerabilities object model showing Details, Source, Exploitability (VEX), Targets Affected, Proof of Concept, Advisories, Risk Ratings, Evidence, Version Ranges, and Recommendations" width="1200" height="99" loading="lazy" />
  <figcaption>Figure 2 — The CycloneDX <code>vulnerabilities[]</code> sub-model. VEX relies primarily on <code>Exploitability (VEX)</code> (<code>analysis</code>) and <code>Targets Affected</code> (<code>affects</code>), while VDR populates the broader risk, advisory, and evidence fields. Source: OWASP CycloneDX official documentation.</figcaption>
</figure>

---

## 3. Embedded VEX vs. Decoupled Standalone VEX + `BOM-Link`

Because CycloneDX uses a unified schema, teams have two architectural patterns for distributing VEX data: **embedded VEX** inside the SBOM, or **decoupled standalone VEX** linked via `BOM-Link`.

<figure class="fig">
  <img src="/images/cyclonedx-vex/vex-sbom-bomlink-flow.svg" alt="Architecture comparison between Pattern A Embedded VEX in a single bom.json artifact and Pattern B Decoupled Standalone VEX linked to an immutable signed sbom.json via BOM-Link urn:cdx" width="960" height="380" loading="lazy" />
  <figcaption>Figure 3 — Embedded VEX (Pattern A) versus Decoupled Standalone VEX + <code>BOM-Link</code> (Pattern B). Decoupling preserves the cryptographic digest and signature of the build-time SBOM while allowing VEX triage statements to evolve independently.</figcaption>
</figure>

### Pattern A: Embedded VEX (Single Artifact)

In Pattern A, `components[]`, `dependencies[]`, and `vulnerabilities[]` live inside the same `bom.json`. This is convenient for small internal pipelines or ephemeral CI scans, but it breaks down in production software distribution: **software inventory is static at build time, while vulnerability knowledge changes daily.** Every time a new CVE is published or an AppSec engineer updates a triage note, embedding VEX forces you to re-generate, re-version, and re-sign the entire SBOM—invalidating content-addressed digests and attestation bundles tied to the original release.

### Pattern B: Decoupled Standalone VEX + `BOM-Link`

Pattern B solves this lifecycle mismatch. The build pipeline produces an immutable, signed `sbom.json` with a unique `serialNumber` (a UUID URN) and `version` (for example, `1`). Later—days or months after release—the security team publishes a separate, lightweight `vex.json` containing *only* `metadata` and `vulnerabilities[]`.

To bind each vulnerability assertion back to the exact component inside the immutable SBOM, CycloneDX defines **`BOM-Link`** using the `urn:cdx` URN scheme:

```text
urn:cdx:<serialNumber>/<version>#<bom-ref>
```

For example, if your release SBOM has `"serialNumber": "urn:uuid:3e671687-395b-41f5-a30f-a58921a69b79"`, `"version": 1`, and a component whose `"bom-ref"` is `"pkg:npm/lodash@4.17.20"`, then your standalone `vex.json` targets that exact component with:

```text
urn:cdx:3e671687-395b-41f5-a30f-a58921a69b79/1#pkg:npm/lodash@4.17.20
```

Notice that the `urn:uuid:` prefix is omitted after `urn:cdx:`, followed by `/<version>` and `#<bom-ref>`. Tools such as **OWASP Dependency-Track** resolve `BOM-Link` URNs automatically, applying VEX triage updates across `vex.json` v1, v2, and v3 without ever touching the signed release SBOM.

---

## 4. Inside `vulnerabilities[].analysis`: The CycloneDX 1.6 / 1.7 VEX Schema

The heart of CycloneDX VEX is the `vulnerabilities[].analysis` object paired with `vulnerabilities[].affects[]`. In **CycloneDX 1.6** (and carried forward into **1.7**), the specification defines an exact vocabulary of **6 `state` values**, **9 `justification` codes**, and **5 `response` actions**, mapped cleanly to CISA's 4 high-level VEX statuses.

<figure class="fig">
  <img src="/images/cyclonedx-vex/vex-state-justification-matrix.svg" alt="Semantic mapping matrix from CISA 4 VEX statuses to CycloneDX 6 analysis.state values, 9 justification codes for not_affected, and 5 response actions for exploitable" width="960" height="440" loading="lazy" />
  <figcaption>Figure 4 — Semantic mapping between CISA's four VEX statuses and CycloneDX 1.6/1.7 <code>analysis.state</code>, <code>analysis.justification</code>, and <code>analysis.response</code> enumerations.</figcaption>
</figure>

### The 6 `analysis.state` Values

| `analysis.state` | CISA Status Equivalent | Meaning & Usage |
|---|---|---|
| `not_affected` | `not_affected` | The component is present, but the vulnerability cannot be exploited in this product. Should be paired with a `justification` code. |
| `false_positive` | `not_affected` | The vulnerability scanner misidentified the component, version, or CPE/PURL match; the vulnerable software is not actually present. |
| `exploitable` | `affected` | The vulnerability is confirmed reachable and impactful in the product context. Pair with `analysis.response` to guide remediation. |
| `resolved` | `fixed` | The vulnerability has been remediated (for example, by upgrading the dependency to a patched release). |
| `resolved_with_pedigree` | `fixed` | Remediated via a backported patch or cherry-picked commit without bumping the upstream version string; documented in `component.pedigree.commits[]`. |
| `in_triage` | `under_investigation` | Initial state while PSIRT or AppSec evaluates reachability and impact. |

### The 9 `analysis.justification` Codes (for `not_affected`)

When `analysis.state` is `not_affected`, CycloneDX provides nine standardized `justification` values so downstream consumers can audit *why* an alert is suppressed:

1. `code_not_present` — The vulnerable file, module, or function was excluded or stripped during build/packaging.
2. `code_not_reachable` — The vulnerable code exists in the binary or package, but no execution path from the application can reach it.
3. `requires_configuration` — Exploitation requires a non-default configuration option that is disabled.
4. `requires_dependency` — Exploitation requires an optional companion library or service that is not included.
5. `requires_environment` — Exploitation depends on an OS, hardware, or runtime environment condition not present in deployment.
6. `protected_by_compiler` — Compiler mitigations (such as stack canaries, CFI, or PIE/ASLR) neutralize the exploit primitive.
7. `protected_at_runtime` — Runtime defenses (such as seccomp, AppArmor, or JVM SecurityManager) block exploitation.
8. `protected_at_perimeter` — Network or perimeter controls (such as WAF rules or firewall ACLs) prevent untrusted input from reaching the target.
9. `protected_by_mitigating_control` — Another explicit compensating control or architectural safeguard mitigates the risk.

### The 5 `analysis.response` Actions, `detail`, Timestamps, and `affects`

When `analysis.state` is `exploitable`, `analysis.response` (an array of strings) tells consumers what action to take:

- `can_not_fix` — No upstream or vendor fix is technically possible.
- `will_not_fix` — The vendor has decided not to issue a patch (for example, end-of-life branch).
- `update` — Upgrade to a patched component or product version.
- `rollback` — Revert to an earlier unaffected version.
- `workaround_available` — Apply a documented configuration change or mitigation until a patch ships.

Alongside `state`, `justification`, and `response`, `analysis` supports:
- `detail`: A human-readable engineering explanation (e.g., call-graph evidence, build flag, or mitigation instructions).
- `firstIssued` and `lastUpdated`: RFC 3339 timestamps tracking when the VEX assessment was initially published and most recently revised.

Finally, `vulnerabilities[].affects[]` identifies the target component (`ref`, either a local `bom-ref` or a `BOM-Link` URN) and optionally `versions[]`, where each entry carries a `version` (or `range` using `vers:` syntax) and a `status` of `affected`, `unaffected`, or `unknown`.

---

## 5. Complete Valid CycloneDX 1.6 JSON VEX Example & CISA Mapping

Below is a complete, schema-valid **CycloneDX 1.6** standalone VEX document (`vex.json`). It demonstrates two real-world triage outcomes against an external immutable SBOM referenced via `BOM-Link`: one `not_affected` assertion with `code_not_reachable`, and one `exploitable` assertion with `update` and `workaround_available`.

```json
{
  "$schema": "http://cyclonedx.org/schema/bom-1.6.schema.json",
  "bomFormat": "CycloneDX",
  "specVersion": "1.6",
  "serialNumber": "urn:uuid:9a4f2c10-7b8e-4d3a-9c12-44118822aabb",
  "version": 1,
  "metadata": {
    "timestamp": "2026-12-06T08:00:00Z",
    "authors": [
      {
        "name": "Acme Product Security (PSIRT)",
        "email": "psirt@acme.example"
      }
    ],
    "tools": {
      "components": [
        {
          "type": "application",
          "name": "vex-publisher",
          "version": "2.4.0"
        }
      ]
    }
  },
  "vulnerabilities": [
    {
      "id": "CVE-2021-23337",
      "source": {
        "name": "NVD",
        "url": "https://nvd.nist.gov/vuln/detail/CVE-2021-23337"
      },
      "analysis": {
        "state": "not_affected",
        "justification": "code_not_reachable",
        "detail": "lodash.template() is never invoked; only lodash/merge and lodash/cloneDeep are imported by the bundle.",
        "firstIssued": "2026-12-01T10:15:00Z",
        "lastUpdated": "2026-12-06T08:00:00Z"
      },
      "affects": [
        {
          "ref": "urn:cdx:3e671687-395b-41f5-a30f-a58921a69b79/1#pkg:npm/lodash@4.17.20",
          "versions": [
            {
              "version": "4.17.20",
              "status": "unaffected"
            }
          ]
        }
      ]
    },
    {
      "id": "CVE-2024-21626",
      "source": {
        "name": "NVD",
        "url": "https://nvd.nist.gov/vuln/detail/CVE-2024-21626"
      },
      "analysis": {
        "state": "exploitable",
        "response": [
          "update",
          "workaround_available"
        ],
        "detail": "Upgrade container runtime base image to runc >= 1.1.12. Workaround: enforce read-only rootfs and drop CAP_SYS_ADMIN.",
        "firstIssued": "2026-12-02T14:30:00Z",
        "lastUpdated": "2026-12-06T08:00:00Z"
      },
      "affects": [
        {
          "ref": "urn:cdx:3e671687-395b-41f5-a30f-a58921a69b79/1#pkg:oci/app-runtime@1.1.11",
          "versions": [
            {
              "version": "1.1.11",
              "status": "affected"
            }
          ]
        }
      ]
    }
  ]
}
```

### Mapping to CISA Minimum Requirements for VEX

To satisfy CISA's [Minimum Requirements for Vulnerability Exploitability eXchange (VEX)](https://www.cisa.gov/resources-tools/resources/minimum-requirements-vulnerability-exploitability-exchange-vex), a VEX document must include three core data groups. Here is how each maps directly to the CycloneDX fields above:

| CISA Minimum Element | CycloneDX 1.6 Field(s) |
|---|---|
| **Document Metadata** (format, author, role, timestamp, version) | `bomFormat`, `specVersion`, `serialNumber`, `version`, `metadata.timestamp`, `metadata.authors[]` |
| **Product & Component Identification** | `affects[].ref` (via `BOM-Link` `urn:cdx` or local `bom-ref`), `affects[].versions[]` |
| **Vulnerability & Status** (ID, status, justification, action/impact statement, timestamps) | `vulnerabilities[].id`, `analysis.state`, `analysis.justification`, `analysis.response`, `analysis.detail`, `analysis.firstIssued`, `analysis.lastUpdated` |

---

## 6. Format Comparison: CycloneDX VEX vs. OpenVEX vs. CSAF 2.0 VEX Profile

CycloneDX is one of three major VEX implementations recognized in the CISA ecosystem alongside **OpenVEX** and **OASIS CSAF 2.0 (Common Security Advisory Framework)**. Choosing between them comes down to your existing SBOM toolchain and advisory workflow:

| Feature | CycloneDX VEX (1.6 / 1.7) | OpenVEX | CSAF 2.0 (VEX Profile) |
|---|---|---|---|
| **Governing Body** | OWASP / Ecma TC54 | Linux Foundation / OpenSSF | OASIS |
| **Primary Design** | Unified BOM standard (SBOM + VEX + VDR + SaaSBOM + ML-BOM) | Minimalist, standalone VEX-only JSON-LD specification | Enterprise/PSIRT security advisory standard with a VEX profile |
| **Serialization** | JSON, XML, Protocol Buffers | JSON (JSON-LD) | JSON |
| **Linking to External SBOM** | Native `BOM-Link` (`urn:cdx:<uuid>/<ver>#<ref>`) | PURL / subcomponent identifiers | Product tree + PURL / CPE / hashes |
| **Analysis Granularity** | 6 `state` values, 9 `justification` codes, 5 `response` actions | 4 CISA statuses, 5 justification codes | 4 product status categories + flags & remediation blocks |
| **Best Fit** | Teams already standardizing on CycloneDX SBOMs & Dependency-Track | Container/OCI image pipelines (e.g., Chainguard, `vexctl`, Cosign) | Large vendors & CERTs publishing formal PSIRT advisories |

If your CI/CD pipeline already generates CycloneDX SBOMs—using `cdxgen`, `syft`, `trivy`, or language-specific CycloneDX plugins—adopting **CycloneDX VEX** eliminates format translation overhead. You gain one schema, native `BOM-Link` references to immutable release SBOMs, and richer triage semantics (`false_positive`, `resolved_with_pedigree`, and 9 granular justifications) that turn noisy SBOM scan reports into an actionable, auditable security signal.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; FURTHER READING</span> <a href="https://cyclonedx.org/capabilities/vex/" target="_blank" rel="noopener noreferrer">CycloneDX VEX Capability</a> · <a href="https://cyclonedx.org/capabilities/vdr/" target="_blank" rel="noopener noreferrer">CycloneDX VDR Capability</a> · <a href="https://cyclonedx.org/capabilities/bomlink/" target="_blank" rel="noopener noreferrer">CycloneDX BOM-Link Capability</a> · <a href="https://cyclonedx.org/docs/1.6/json/" target="_blank" rel="noopener noreferrer">CycloneDX 1.6 JSON Reference</a> · <a href="https://owasp.github.io/blog/2023/02/07/vdr-vex-comparison" target="_blank" rel="noopener noreferrer">VDR vs VEX Comparison</a> · <a href="https://www.cisa.gov/resources-tools/resources/minimum-requirements-vulnerability-exploitability-exchange-vex" target="_blank" rel="noopener noreferrer">Minimum Requirements for Vulnerability Exploitability eXchange (VEX)</a> · <a href="https://github.com/CycloneDX/bom-examples/tree/master/VEX" target="_blank" rel="noopener noreferrer">CycloneDX VEX Examples</a></p>
