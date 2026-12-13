---
title: 'NIST IR 8547 Explained: The 2030–2035 Post-Quantum Cryptography Cutoff'
description: 'A clear guide to NIST IR 8547 (October 27, 2026 Final): which RSA and ECC algorithms expire after 2030/2035, how the final removed the >=128-bit exemption, and how FIPS 203, 204, and 205 replace them.'
pubDate: 2026-12-05T01:05:47+01:00
category: 'Security'
cardImage: ./cover.webp
tags: ['Security', 'Cryptography', 'PQC', 'NIST', 'Standards']
keywords: ["NIST IR 8547", "Post-Quantum Cryptography", "PQC Migration", "FIPS 203 ML-KEM", "FIPS 204 ML-DSA", "FIPS 205 SLH-DSA", "RSA ECC Deprecation 2030", "Cryptography Engineering", "Security Architect", "Compliance & Standards"]
readTime: '10 min read'
---

On October 27, 2026, the National Institute of Standards and Technology (NIST) published the final version of **NIST IR 8547**, *Transition to Post-Quantum Cryptography Standards*. While the 34-page document is written for federal agencies and standards bodies, it acts as the de facto deprecation schedule for the entire software industry—telling architects and engineers exactly when classical RSA and elliptic-curve cryptography (ECC) stop being compliant, which algorithms survive intact, and which post-quantum replacements to adopt first.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://csrc.nist.gov/pubs/ir/8547/final" target="_blank" rel="noopener noreferrer">Transition to Post-Quantum Cryptography Standards</a> (<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">Official PDF</a> · <a href="https://doi.org/10.6028/NIST.IR.8547" target="_blank" rel="noopener noreferrer">DOI 10.6028/NIST.IR.8547</a>) · <a href="https://www.nist.gov/news-events/news/2026/10/nist-report-provides-guidelines-transition-post-quantum-cryptography" target="_blank" rel="noopener noreferrer">NIST News Release (October 2026)</a></p>

<figure class="mfig-frame">
<img src="/images/nist-ir-8547/fig01-nist-ir-8547-cover.avif" alt="Official cover page of NIST IR 8547 Final, Transition to Post-Quantum Cryptography Standards, published October 2026" loading="eager" />
<figcaption>FIG 01 // Official NIST IR 8547 Final cover page (October 2026), authored by Dustin Moody, Ray Perlner, Andrew Regenscheid, Angela Robinson, and David Cooper (<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">NIST.IR.8547.pdf</a>).</figcaption>
</figure>

## 1. Why Quantum Computers Break Public-Key Math (But Not AES or SHA-256)

To understand NIST IR 8547, you only need one core distinction: **asymmetric (public-key) cryptography** and **symmetric cryptography** fail differently against quantum computers.

- **Public-key math is broken by Shor's algorithm:** RSA relies on the difficulty of factoring large integers; Diffie-Hellman (DH), ECDH, ECDSA, and EdDSA rely on the difficulty of computing discrete logarithms over finite fields or elliptic curves. A sufficiently large fault-tolerant quantum computer running **Shor's algorithm** solves both problems in polynomial time. Increasing key sizes (for example, moving from RSA-2048 to RSA-4096) does not restore safety.
- **Symmetric math and hashes remain resilient:** Symmetric ciphers (`AES-128`, `AES-192`, `AES-256`, `Ascon-AEAD128`) and cryptographic hash functions (`SHA-256`, `SHA-384`, `SHA-512`, `SHA-3`, `SHAKE`) do not rely on algebraic trapdoors. Quantum search via **Grover's algorithm** only offers a quadratic speedup, which at most halves effective bit strength in idealized models. As a result, NIST IR 8547 confirms that **≥ 128-bit symmetric algorithms and hashes do not require a post-quantum migration** away from their existing standards. (Only legacy 112-bit symmetric schemes and `SHA-1` are scheduled to be disallowed after 2030 under SP 800-131A.)

### The "Harvest Now, Decrypt Later" Asymmetric Trap

Even though cryptanalytically relevant quantum computers (CRQCs) do not exist today, **key establishment cannot wait until 2035**. An adversary can record encrypted TLS, VPN, or SSH traffic today ("harvest now") and decrypt it years later once a quantum computer is available ("decrypt later").

Digital signatures behave differently: an attacker cannot retroactively forge a signature that was verified in 2026, though long-lived root certificates, firmware signing keys, and code-signing roots still require early migration. That is why both NIST IR 8547 and U.S. federal mandates prioritize **key establishment first, signatures second**.

<figure class="mfig-frame">
<img src="/images/nist-ir-8547/pqc-transition-map.svg" alt="Monochrome transition map showing classical algorithms, the 2030 deprecation and 2035 disallowance cutoffs, accelerated federal deadlines, and NIST PQC replacements FIPS 203, 204, and 205" loading="lazy" />
<figcaption>FIG 02 // NIST IR 8547 transition map: classical public-key algorithms face a unified 2030 deprecation and 2035 disallowance window, while ≥ 128-bit symmetric primitives remain NIST-approved.</figcaption>
</figure>

## 2. Reading the NIST Status Labels (SP 800-131A)

NIST IR 8547 uses four formal status definitions from **SP 800-131A**. Knowing the exact difference between *Deprecated* and *Disallowed* is essential when planning multi-year product roadmaps:

| Status | Official Meaning in NIST IR 8547 (Sec. 4.1) | Practical Impact for Engineering Teams |
| :--- | :--- | :--- |
| **Acceptable** | Algorithm and key length/strength in a FIPS or SP are approved for use in accordance with associated guidance. | Safe for new deployments and default configurations. |
| **Deprecated** | May be used, but there is some security risk; the data owner must examine this risk potential and decide whether to continue using it. | Stop using it in new systems; document risk acceptance if legacy systems still depend on it. |
| **Disallowed** | No longer allowed for the stated purpose. | Non-compliant for generating new signatures or establishing new keys under NIST standards. |
| **Legacy use** | May only be used to process already protected information (e.g., decrypt ciphertext data or verify an existing digital signature). | Permitted only to read historical archives or verify old artifacts—never to protect new data. |

## 3. The Big October 2026 Change: No More ≥ 128-Bit Exemption

If you read the **November 12, 2024 Initial Public Draft (IPD)** of NIST IR 8547, you may remember a softer rule for stronger classical keys: in the 2024 draft, only 112-bit parameter sets (such as `RSA-2048`) were marked *Deprecated after 2030 / Disallowed after 2035*, while **≥ 128-bit schemes** (`EdDSA`, `ECDSA P-256+`, `RSA-3072+`) skipped the 2030 deprecation and were only marked *Disallowed after 2035*.

**The October 27, 2026 Final removes that exemption.** In Tables 2 and 4 of the final report, **all** quantum-vulnerable public-key algorithms (≥ 112 bits, explicitly including `EdDSA ≥ 128 bits`) share the exact same cutoff:

- **Deprecated after 2030**
- **Disallowed after 2035**

| Algorithm Family | Classical Strength | 2024 IPD Status | **Oct 2026 Final Status** |
| :--- | :--- | :--- | :--- |
| **ECDSA** (`FIPS 186-5`) | ≥ 112 bits | 112-bit: Depr. 2030 / Disall. 2035<br>≥ 128-bit: Disallowed after 2035 | **All ≥ 112 bits: Deprecated after 2030 / Disallowed after 2035** |
| **EdDSA** (`FIPS 186-5`) | ≥ 128 bits | Disallowed after 2035 only | **Deprecated after 2030 / Disallowed after 2035** |
| **RSA Signatures** (`FIPS 186-5`) | ≥ 112 bits | 112-bit: Depr. 2030 / Disall. 2035<br>≥ 128-bit: Disallowed after 2035 | **All ≥ 112 bits: Deprecated after 2030 / Disallowed after 2035** |
| **DH / MQV & ECDH / ECMQV** (`SP 800-56Ar3`) | ≥ 112 bits | 112-bit: Depr. 2030 / Disall. 2035<br>≥ 128-bit: Disallowed after 2035 | **All ≥ 112 bits: Deprecated after 2030 / Disallowed after 2035** |
| **RSA Key Establishment** (`SP 800-56Br2`) | ≥ 112 bits | 112-bit: Depr. 2030 / Disall. 2035<br>≥ 128-bit: Disallowed after 2035 | **All ≥ 112 bits: Deprecated after 2030 / Disallowed after 2035** |

*(Note: Previously, `SP 800-57 Part 1 Rev. 5` projected disallowing 112-bit public-key schemes on January 1, 2031. NIST IR 8547 replaces that cliff with a unified 2030 deprecation and 2035 disallowance window so organizations can migrate directly to PQC without an intermediate classical key-size bump.)*

<figure class="mfig-frame">
<img src="/images/nist-ir-8547/fig02-nist-ir-8547-timeline-table.avif" alt="Official NIST IR 8547 page 22 showing Table 1 post-quantum security categories and Table 2 quantum-vulnerable digital signature algorithms" loading="lazy" />
<figcaption>FIG 03 // Excerpt from NIST IR 8547 Final (p. 22): Table 1 defines Post-Quantum Security Categories 1–5, and Table 2 marks ECDSA, EdDSA, and RSA as Deprecated after 2030 and Disallowed after 2035 (<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">NIST.IR.8547.pdf</a>).</figcaption>
</figure>

## 4. Accelerated U.S. Federal Deadlines: EO 14412, OMB M-26-15, and TLS 1.3

While **NSM-10** (May 2022) set 2035 as the overall federal completion target, the October 2026 Final incorporates two major June 2026 directives that pull the real-world deadlines forward for sensitive government systems:

- **Executive Order 14412** (June 22, 2026) and **OMB Memorandum M-26-15** (June 24, 2026, *Execution of the Migration to Post-Quantum Cryptography*): Require federal agencies to mitigate as much quantum risk as feasible by **December 31, 2030**. Specifically, federal **High Value Assets (HVAs)** and **High Impact Systems** (systems with at least one FIPS 199 security objective rated "high", or holding data that remains mission-sensitive in 2030) must adopt PQC by:
  - **December 31, 2030** for **key establishment**
  - **December 31, 2031** for **digital signatures**
- **TLS 1.3 Mandate (`EO 14306` & `OMB M-26-15`):** Federal agencies must support **TLS version 1.3 no later than January 2, 2030**. Because TLS 1.3 is the protocol foundation for modern hybrid PQC key exchange, dropping TLS 1.2 dependencies is a prerequisite for PQC rollout.

NIST explicitly notes that the **2030–2035 deprecation window** exists to accommodate lower-risk systems and hardware constraints—it **does not relax** the earlier 2030/2031 deadlines for high-sensitivity federal systems.

## 5. Interactive Cutoff & Replacement Explorer

Use the explorer below to check how NIST IR 8547 applies to a specific algorithm, deployment environment (general commercial, Federal HVA under EO 14412, or legacy verify/decrypt), and target year.

<div id="pqc8547-demo" data-lang="en"></div>
<script type="module" src="/js/nist-ir-8547-demo.js"></script>

## 6. Your PQC Replacement Toolkit: FIPS 203, 204, 205, and Beyond

NIST IR 8547 maps every retiring public-key algorithm to standardized post-quantum replacements, ranked against five **Post-Quantum Security Categories** (Cat 1 ≈ `AES-128`, Cat 2 ≈ `SHA-256`, Cat 3 ≈ `AES-192`, Cat 4 ≈ `SHA3-384`, Cat 5 ≈ `AES-256`).

### Key Establishment: FIPS 203 (`ML-KEM`) and Hybrid Combiners

- **Primary Standard — `ML-KEM` (`FIPS 203`, derived from CRYSTALS-Kyber):** A module-lattice Key Encapsulation Mechanism. NIST recommends **`ML-KEM-768`** (192-bit / Category 3) as the default choice for general use, alongside `ML-KEM-512` (Category 1) for constrained environments and `ML-KEM-1024` (Category 5) for maximum security.
- **Backup KEM — `HQC` (`NIST IR 8545`):** Selected in Round 4 (2025) as a code-based backup to lattice cryptography; a dedicated HQC-KEM FIPS standard is under development.
- **Hybrid Key Establishment & the FIPS 140 Rule:** During transition, protocols commonly combine a classical key exchange with a post-quantum KEM—such as OpenSSH's `mlkem768x25519-sha256` or TLS 1.3 `X25519MLKEM768`. NIST IR 8547 (Sec. 3.2.1 & 4.1.2) clarifies that **as long as at least one component in an approved composite/hybrid scheme is an approved PQC algorithm (e.g., `ML-KEM`), the combination can be FIPS 140-validated**, even if the classical component is later disallowed. Key combiner rules are detailed in **`SP 800-227`** (*Recommendations for Key-Encapsulation Mechanisms*).

### Digital Signatures: FIPS 204 (`ML-DSA`), FIPS 205 (`SLH-DSA`), and Stateful Trees

- **Primary Standard — `ML-DSA` (`FIPS 204`, derived from CRYSTALS-Dilithium):** Lattice-based signatures recommended for general-purpose authentication, TLS certificates, and API signing: `ML-DSA-44` (Category 2), `ML-DSA-65` (Category 3), and `ML-DSA-87` (Category 5).
- **Stateless Hash-Based Backup — `SLH-DSA` (`FIPS 205`, derived from SPHINCS+):** Larger signatures and slower signing, but relies solely on hash-function security assumptions (`SHA2` or `SHAKE` variants at 128/192/256 bits, in `s` small or `f` fast profiles). Ideal as a conservative fallback if lattice assumptions are ever weakened.
- **Stateful Hash-Based Signatures — `LMS/HSS` & `XMSS` (`SP 800-208`):** Strictly for **firmware and software signing** where key state (never reusing a one-time leaf index) can be rigorously enforced. Not approved for general-purpose use.
- **Compact Lattice Signature in Progress — `FALCON` (`FN-DSA`):** A compact lattice signature standard is under development, alongside additional non-lattice candidates under evaluation via `NIST IR 8528`.

<figure class="mfig-frame">
<img src="/images/nist-ir-8547/fig03-fips-pqc-standards.avif" alt="Official NIST IR 8547 page 23 showing Table 3 post-quantum digital signature algorithms including ML-DSA, SLH-DSA, LMS/HSS, and XMSS" loading="lazy" />
<figcaption>FIG 04 // Excerpt from NIST IR 8547 Final (p. 23): Table 3 lists approved post-quantum digital signature algorithms—ML-DSA (FIPS 204), SLH-DSA (FIPS 205), and stateful hash-based schemes (SP 800-208) (<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">NIST.IR.8547.pdf</a>).</figcaption>
</figure>

## 7. What Survives Unchanged: Symmetric & Hash Primitives

If your architecture uses `AES-128`, `AES-192`, or `AES-256` (`FIPS 197`), `Ascon-AEAD128` (`SP 800-232`), `SHA-256` / `SHA-384` / `SHA-512`, `SHA-3`, `SHAKE128/256`, or `Ascon-Hash256` / `Ascon-XOF128`, **no post-quantum algorithm replacement is needed**. NIST IR 8547's additions in the 2026 Final—specifically **Ascon** (`SP 800-232`) in Tables 7 and 8—confirm that modern lightweight symmetric cryptography is already quantum-ready. Your engineering priority is strictly **inventorying and replacing public-key primitives**: TLS handshakes, SSH host/user keys, JWT/OIDC signing, mTLS certificates, and code-signing pipelines.

<p class="mfig-source-note"><strong>Canonical References:</strong> <a href="https://csrc.nist.gov/pubs/ir/8547/final" target="_blank" rel="noopener noreferrer">NIST IR 8547 Final: Transition to Post-Quantum Cryptography Standards</a> (<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">PDF</a> · <a href="https://doi.org/10.6028/NIST.IR.8547" target="_blank" rel="noopener noreferrer">DOI 10.6028/NIST.IR.8547</a>) · <a href="https://www.nist.gov/news-events/news/2026/10/nist-report-provides-guidelines-transition-post-quantum-cryptography" target="_blank" rel="noopener noreferrer">NIST News Release (Oct 2026)</a> · <a href="https://csrc.nist.gov/pubs/fips/203/final" target="_blank" rel="noopener noreferrer">FIPS 203 (ML-KEM)</a> · <a href="https://csrc.nist.gov/pubs/fips/204/final" target="_blank" rel="noopener noreferrer">FIPS 204 (ML-DSA)</a> · <a href="https://csrc.nist.gov/pubs/fips/205/final" target="_blank" rel="noopener noreferrer">FIPS 205 (SLH-DSA)</a> · <a href="https://csrc.nist.gov/pubs/ir/8547/ipd" target="_blank" rel="noopener noreferrer">NIST IR 8547 IPD (Nov 2024, Withdrawn)</a></p>
