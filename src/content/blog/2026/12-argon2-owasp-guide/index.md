---
title: "Argon2d, Argon2i, and Argon2id Explained: OWASP Minimum Thresholds and Production Tuning"
description: "A technical guide to Argon2's three variants (Argon2d, Argon2i, Argon2id) under RFC 9106 and the OWASP Password Storage Cheat Sheet, covering Option A (46 MiB, t=1, p=1), Option B (19 MiB, t=2, p=1), 100–300 ms host tuning, concurrency RAM budgets, and production code."
pubDate: 2026-12-06T21:49:51+01:00
category: "Security"
tags: ["Argon2", "Argon2id", "OWASP", "Password Hashing", "Cryptography", "Authentication", "RFC 9106"]
keywords: ["Argon2id", "Argon2d", "Argon2i", "RFC 9106", "OWASP Password Storage", "Memory-Hard KDF", "Authentication Security", "Application Security", "DevSecOps", "Security Architect"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Argon2d, Argon2i, and Argon2id featuring the official OWASP logo, Option A (46 MiB, t=1, p=1), Option B (19 MiB, t=2, p=1), and 100–300 ms login verification tuning"
---

# Argon2d, Argon2i, and Argon2id Explained: OWASP Minimum Thresholds and Production Tuning

Storing user passwords safely requires more than a salted cryptographic digest. Fast hash functions such as SHA-256 or BLAKE2b evaluate in nanoseconds with negligible SRAM footprint, allowing modern GPUs and custom ASICs to test tens of billions of guesses per second per device. Even older CPU-hard key derivation functions (KDFs) like PBKDF2-HMAC-SHA256 consume almost no RAM, making massive parallel cracking on off-the-shelf GPUs inexpensive. To raise the hardware cost of offline brute-force attacks, password hashing relies on **memory-hard functions**—algorithms that force every parallel cracking unit to allocate and repeatedly traverse tens of megabytes of low-latency memory. Selected as the winner of the Password Hashing Competition (PHC) in 2015 and standardized in **RFC 9106**, **Argon2** provides three distinct variants—**Argon2d**, **Argon2i**, and **Argon2id**—each trading off GPU/ASIC resistance against cache-timing side-channel defense.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Password Storage Cheat Sheet</a> · <a href="https://www.rfc-editor.org/rfc/rfc9106" target="_blank" rel="noopener noreferrer">RFC 9106: Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications</a> · <a href="https://github.com/P-H-C/phc-winner-argon2" target="_blank" rel="noopener noreferrer">P-H-C/phc-winner-argon2</a> · <a href="https://www.password-hashing.net/" target="_blank" rel="noopener noreferrer">Password Hashing Competition (PHC)</a></p>

## 1. Memory-Hard Architecture (RFC 9106)

Under [RFC 9106](https://www.rfc-editor.org/rfc/rfc9106), Argon2 operates over a contiguous memory matrix of **1024-byte blocks** `B[i][j]`. Three primary cost parameters govern its resource profile:

- **`m` (Memory size in KiB):** Total memory allocated for the hash computation. RFC 9106 rounds `m` down to a multiple of `4 * p` blocks (`m' = 4 * p * floor(m / (4 * p))`), ensuring every lane and slice has identical dimensions.
- **`p` (Parallelism / lanes):** The number of independent rows (lanes) `i` in `0 .. p - 1` that can be computed concurrently across CPU threads.
- **`t` (Time cost / passes):** The number of full iterations `r` in `0 .. t - 1` over the entire memory matrix.

Each lane contains `q = m' / p` blocks, and the matrix is partitioned vertically into **`SL = 4` synchronization slices** (`sl` in `0 .. 3`), each `q / 4` blocks wide. Initialization hashes the password `P`, salt `S`, parallelism `p`, tag length `T`, version `v = 0x13` (19), type `y`, memory `m`, passes `t`, optional secret key `K`, and associated data `X` using **BLAKE2b** into a 64-byte seed `H_0`. A variable-length BLAKE2b construction `H'` then expands `H_0` into the first two blocks `B[i][0]` and `B[i][1]` of every lane `i`.

<figure class="mfig">
  <img src="/images/argon2-owasp/fig01-argon2-memory-filling-official.avif" alt="Official Argon2 memory-filling diagram showing H_0 initialization, 1024-byte blocks across p lanes, and compression function G computing B[i][j] from B[i][j-1] and a reference block B[i'][j']" width="1200" height="640" loading="lazy" />
  <figcaption><strong>Figure 1 — Argon2 Memory Initialization and Block Compression:</strong> BLAKE2b derives <code>H_0</code> and fills the first two columns of each lane; subsequent blocks <code>B[i][j]</code> are computed by the compression function <code>G</code> from the previous block <code>B[i][j-1]</code> and a pseudorandomly indexed reference block <code>B[i'][j']</code>. Source: <a href="https://www.password-hashing.net/" target="_blank" rel="noopener noreferrer">PHC Argon2 Specification</a>.</figcaption>
</figure>

Every remaining block `B[i][j]` is produced by the Blake2b-derived **compression function `G(X, Y)`**, which XORs two 1024-byte inputs (`X = B[i][j-1]` and `Y = B[i'][j']`), applies eight rounds of the `P` permutation across rows and columns, and XORs the input state back in (feed-forward). On pass `r = 0`, blocks are overwritten directly; on subsequent passes (`r >= 1`), `G`'s output is XORed with the existing block at `B[i][j]` so earlier state cannot be discarded.

Crucially, `p` lanes execute in parallel **only within a single vertical slice** `sl`. Because a lane `i` in slice `sl` may reference blocks produced by other lanes in earlier slices (or within the same slice if `sl == 0` on `r == 0`, restricted to the current lane), all `p` threads synchronize at every slice boundary before advancing to `sl + 1`. After `t` passes complete, Argon2 XORs the final column across all lanes (`B[0][q-1] XOR ... XOR B[p-1][q-1]`) and applies `H'` to output the final tag of length `T`.

<figure class="mfig">
  <img src="/images/argon2-owasp/fig02-argon2-parallel-slices-official.avif" alt="Official Argon2 parallel slice synchronization diagram showing p lanes partitioned into SL=4 vertical slices with barrier synchronization between slices" width="1200" height="511" loading="lazy" />
  <figcaption><strong>Figure 2 — Parallel Lanes and <code>SL = 4</code> Slice Synchronization:</strong> All <code>p</code> lanes compute blocks concurrently within each vertical slice and synchronize at slice boundaries before cross-lane references are permitted. Source: <a href="https://www.password-hashing.net/" target="_blank" rel="noopener noreferrer">PHC Argon2 Specification</a>.</figcaption>
</figure>

### Why Argon2 Beats SHA-3 for Password Hashing

Engineers occasionally ask whether **SHA-3** (NIST FIPS 202 / Keccak)—either raw, salted, or iterated—can replace Argon2 for password storage. In practice, SHA-3 and Argon2 solve fundamentally different problems:

- **Design goal mismatch:** SHA-3 is a general-purpose fast cryptographic hash engineered for high throughput and a minimal hardware footprint. Its entire **1,600-bit (200-byte)** sponge state fits inside CPU or ASIC registers, making it ideal for file integrity checks, digital signatures, and high-entropy key derivation—not slowing down offline brute-force attacks against low-entropy human passwords.
- **Memory-hardness vs. register-only hashing:** SHA-3's Keccak-f[1600] permutation uses only bitwise operations (`XOR`, `AND`, `NOT`, and bit rotations) with virtually zero RAM dependency. That lets GPUs, FPGAs, and custom ASICs pack thousands of parallel evaluation pipelines onto a single chip. Argon2 forces every guess to allocate and repeatedly traverse tens of megabytes (`19–46 MiB` minimum per OWASP), bottlenecking attackers on SRAM/HBM die area and memory bandwidth rather than raw ALU count.
- **Iterated SHA-3 / PBKDF2-HMAC-SHA3 still loses:** Increasing iteration counts with `PBKDF2-HMAC-SHA3` or repeated `SHA3-256` calls raises linear CPU time, but the workload remains strictly compute-bound with zero memory hardness, so parallel GPU and ASIC cracking rigs retain their orders-of-magnitude hardware advantage. By contrast, Argon2 exposes independent **`m` (memory)**, **`t` (time)**, and **`p` (parallelism)** knobs plus native salt (`S`), optional secret key/pepper (`K`), and associated-data (`X`) inputs under [RFC 9106](https://www.rfc-editor.org/rfc/rfc9106).

| Dimension | SHA-3 (FIPS 202) | Argon2id (RFC 9106) |
| :--- | :--- | :--- |
| **Purpose** | General-purpose fast cryptographic hash | Memory-hard password hashing & KDF |
| **State / Memory per Guess** | 1,600-bit (200-byte) register-only state | Configurable `m` (19–46 MiB+ OWASP minimum) |
| **GPU / ASIC Resistance** | Low (thousands of parallel pipelines per chip) | High (bottlenecked by SRAM/HBM area & bandwidth) |
| **Tunable Memory Cost** | None (even when iterated via PBKDF2) | Independent `m`, `t`, and `p` cost parameters |
| **Native Salt & Pepper** | None (requires external wrapping) | Built-in salt `S`, secret key `K`, and associated data `X` |
| **Recommended Use** | File integrity, signatures, high-entropy KDFs | Interactive password storage & authentication |

---

## 2. Argon2d vs. Argon2i vs. Argon2id

The sole difference between Argon2's three variants is **how the reference block indices `(i', j')` are chosen**—specifically, how the two 32-bit pseudorandom integers `J_1` and `J_2` are generated:

| Property | Argon2d (`y = 0`) | Argon2i (`y = 1`) | Argon2id (`y = 2`) |
| :--- | :--- | :--- | :--- |
| **Indexing Mode** | Data-dependent (`J_1, J_2` from `B[i][j-1]`) | Data-independent (via `G` on public counters) | Hybrid (`r=0, sl=0..1`: Argon2i; rest: Argon2d) |
| **Cache-Timing Side-Channel Resistance** | Vulnerable (memory access pattern depends on password) | Immune (memory addresses are deterministic) | Immune in first half of pass 0; protected thereafter |
| **Low-Storage TMTO Penalty** | ~1.33x time-memory trade-off | ~5x TMTO at `t = 1..2` (needs `t >= 3`) | ~2.1x at `t = 1`; ~1.33x at `t >= 2` |
| **GPU / ASIC Cracking Resistance** | Strongest | Weaker at low `t` | Matches Argon2d at `t >= 2` |
| **Recommended Use Case** | Offline crypto / key derivation without side-channel threat | Legacy systems requiring pure data-independent access | **Default for all password hashing & authentication** |

### Why Each Variant Behaves Differently

1. **Argon2d (`y = 0`):** Reads `J_1` and `J_2` directly from the first 64 bits of the previous block `B[i][j-1]`. Because an attacker cannot predict which memory block will be accessed next without actually computing `B[i][j-1]`, Argon2d achieves the tightest time-memory trade-off (TMTO) bound (~1.33x) and maximum resistance against GPU/ASIC memory-reduction attacks. However, on shared multi-tenant servers or virtualized hosts, an attacker monitoring L1/L2 CPU cache lines can infer password-dependent memory access patterns.
2. **Argon2i (`y = 1`):** Generates `J_1` and `J_2` by running `G` in counter mode over public metadata `(r, i, sl, m', t, y, counter)`. Because every memory address is independent of the password, cache-timing side-channel attacks leak zero information about the secret. The trade-off is predictability: an attacker can pre-analyze the access graph and discard blocks early, achieving up to a **5x** low-storage TMTO advantage at `t = 1` or `t = 2`—which is why Argon2i requires `t >= 3` to remain competitive.
3. **Argon2id (`y = 2`):** Combines both approaches in a single pass-and-slice schedule. During the **first half of the first pass** (`r = 0`, slices `sl = 0` and `sl = 1`), Argon2id uses **Argon2i** data-independent indexing to mix the password into memory without leaking cache-timing patterns. Starting at slice `sl = 2` of pass `0` and continuing through all subsequent passes (`r >= 1`), it switches to **Argon2d** data-dependent indexing. Once the first half of memory is populated with high-entropy password-derived blocks, data-dependent lookups no longer expose raw password bits to cache-timing observers while restoring Argon2d's ~1.33x TMTO resistance for `t >= 2` (~2.1x at `t = 1`).

<figure class="mfig">
  <img src="/images/argon2-owasp/fig03-argon2d-vs-argon2i-vs-argon2id.svg" alt="Comparison diagram of Argon2d data-dependent indexing, Argon2i data-independent counter indexing, and Argon2id hybrid schedule switching from Argon2i in slices 0-1 of pass 0 to Argon2d in slices 2-3 and pass r>=1" width="960" height="440" loading="lazy" />
  <figcaption><strong>Figure 3 — Indexing Schedules Across Argon2d, Argon2i, and Argon2id:</strong> <code>Argon2id</code> runs data-independent addressing during <code>r = 0, sl = 0..1</code> to neutralize cache-timing leaks, then switches to data-dependent addressing for <code>sl = 2..3</code> and all passes <code>r &gt;= 1</code>.</figcaption>
</figure>

---

## 3. OWASP Password Storage Cheat Sheet: Option A, Option B, and 100–300 ms Host Tuning

The [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) is unambiguous: **new systems should adopt Argon2id directly**. Rather than copying a single static parameter set across every environment, OWASP defines **minimum acceptable configurations** and instructs engineers to **benchmark upward on the actual production host toward ~100–300 ms per login verification** (keeping interactive logins well under 1 second and within the server's memory ceiling).

### OWASP Minimum Parameter Equivalence Table

OWASP provides a sliding scale of minimum Argon2id configurations—all using `p = 1`—that trade RAM for iteration count:

| Configuration Tier | Memory (`m`) | Passes (`t`) | Parallelism (`p`) | Notes & Constraints |
| :--- | :--- | :--- | :--- | :--- |
| **Option A (RAM-first)** | `47104` (46 MiB) | `1` | `1` | Lowest latency for 46 MiB+; **do not use with Argon2i** |
| **Option B (Balanced)** | `19456` (19 MiB) | `2` | `1` | **Recommended default** for memory-constrained containers; **do not use with Argon2i** |
| **Lower-RAM Fallback 1** | `12288` (12 MiB) | `3` | `1` | Minimum viable tier for Argon2i if required for legacy reasons |
| **Lower-RAM Fallback 2** | `9216` (9 MiB) | `4` | `1` | Higher CPU latency per MiB |
| **Lower-RAM Fallback 3** | `7168` (7 MiB) | `5` | `1` | Absolute OWASP floor; prefer Option B or Option A when RAM allows |

> **OWASP Warning on Argon2i:** Never use the `t = 1` (46 MiB) or `t = 2` (19 MiB) configurations with **Argon2i**. Because Argon2i is vulnerable to low-storage TMTO attacks at low pass counts, OWASP explicitly restricts `t = 1` and `t = 2` to **Argon2id** and requires `t >= 3` if Argon2i is ever used.

### Why `p = 1` Is Standard on Web Servers & How to Size Concurrency RAM Budgets

On an authentication API serving many simultaneous users, setting `p > 1` (multi-threaded hashing per single request) rarely improves throughput: spawning multiple worker threads per login increases thread-pool contention and synchronization overhead, whereas `p = 1` lets the OS scheduler run one hash per core across concurrent requests cleanly.

More importantly, **memory cost `m` multiplies linearly with concurrency**:

```text
Peak Hashing RAM = concurrent_logins × m
```

Consider a containerized auth service with a `1024 MiB` (`mem_limit`) cgroup cap handling **20 concurrent login verifications** behind an async semaphore:

- **Option A (`m = 46 MiB, t = 1, p = 1`):** `20 × 46 MiB = 920 MiB` — leaves only ~104 MiB for the runtime, TLS buffers, and DB pools, risking OOM kills during traffic spikes.
- **Option B (`m = 19 MiB, t = 2, p = 1`):** `20 × 19 MiB = 380 MiB` — leaves ~644 MiB of headroom while still meeting OWASP's minimum security threshold.

Once you pick Option A or Option B based on your concurrency budget, **benchmark on the production target CPU** and increase `t` (or `m`, if RAM permits) until a single verification takes **100–300 ms**. Pair the verifier with a **bounded concurrency semaphore** (e.g., `max_concurrent_hashes = floor(available_ram_budget / m)`) so a credential-stuffing burst queues or returns `429 Too Many Requests` instead of triggering an OOM kill.

<figure class="mfig">
  <img src="/images/argon2-owasp/fig04-owasp-options-and-ram-budget.svg" alt="Chart comparing OWASP Option A (46 MiB, t=1, p=1) and Option B (19 MiB, t=2, p=1) memory-vs-pass trade-offs, peak RAM at 20 concurrent logins (920 MiB vs 380 MiB), and the 100-300 ms host tuning target" width="960" height="430" loading="lazy" />
  <figcaption><strong>Figure 4 — OWASP Minimum Thresholds and Concurrency RAM Budgeting:</strong> Comparing Option A (<code>46 MiB, t=1</code>) against Option B (<code>19 MiB, t=2</code>) under 20 concurrent verifications, alongside the 100–300 ms host-tuning window.</figcaption>
</figure>

### FIPS 140 and NIST SP 800-63B Compliance Boundaries

Before standardizing on Argon2id across regulated workloads, check whether your environment requires **FIPS 140-2 / FIPS 140-3** validated cryptography:

- **FIPS 140-3 & NIST Approved List Gap:** While [NIST SP 800-63B (2017 Rev. 3, Sec. 5.1.1.2)](https://pages.nist.gov/800-63-3/sp800-63b.html) encouraged memory-hard functions and cited `PBKDF2` ([SP 800-132](https://csrc.nist.gov/pubs/sp/800/132/final)) and `Balloon` as examples, and [NIST SP 800-63B-4 (2025, Sec. 3.1.1.2)](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/#passwordver) defers directly to `SP 800-132` (or updated NIST guidelines on password hashing schemes), **Argon2** is not currently specified in `SP 800-132` or on the CMVP [FIPS 140-3](https://csrc.nist.gov/pubs/fips/140-3/final) approved security functions list (`SP 800-140C Rev. 2`).
- **OWASP FIPS Fallback:** When strict FIPS 140-2 or FIPS 140-3 compliance is mandated, the [OWASP Password Storage Cheat Sheet (PBKDF2)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2) directs teams to use **`PBKDF2-HMAC-SHA256` with at least 600,000 iterations** (or `220,000` iterations for `PBKDF2-HMAC-SHA512`), rather than Argon2id.

---

## 4. PHC String Format, Salt, Pepper, and Implementation Examples

Always serialize Argon2id hashes in the standard **PHC string format** rather than storing raw digests without metadata. A compliant encoded string records the algorithm, version (`19` = `0x13`), exact cost parameters, Base64-encoded salt (unpadded), and Base64-encoded tag:

```text
$argon2id$v=19$m=47104,t=1,p=1$c29tZXNhbHR2YWx1ZQ$4x8fQ9vK2mN7pL1wR5tY8zB3cV6nM0qA4sD7fG2hJ5k
```

### Production Storage Checklist

- **Salt:** Generate a unique **16-byte (128-bit)** cryptographically secure random salt (`CSPRNG`) per password. Never reuse salts across accounts.
- **Tag length:** Output **32 bytes (256 bits)** for the derived hash tag.
- **Optional Peppering:** If your threat model includes SQL-injection read-only database dumps, combine the password with an application-wide **pepper** stored outside the database (e.g., in an HSM, KMS, or secrets vault). You can pass the pepper via Argon2's built-in secret key parameter `K` or pre-hash the password with `HMAC-SHA256(pepper, password)` before passing it to Argon2id.
- **Transparent Re-hashing on Login:** Because the PHC string embeds `m`, `t`, and `p`, your login handler can verify an older hash with its stored parameters, compare them against your current policy (e.g., `m = 47104, t = 2, p = 1`), and silently re-hash and update the database record on successful authentication.

### Production Code Examples

#### Go (`golang.org/x/crypto/argon2`)

```go
package auth

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"strings"

	"golang.org/x/crypto/argon2"
)

const (
	memKiB  uint32 = 47104 // OWASP Option A: 46 MiB (use 19456 for Option B)
	passes  uint32 = 2     // Tuned upward on target host toward 100-300 ms
	threads uint8  = 1
	keyLen  uint32 = 32
)

func HashPassword(password string) (string, error) {
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	hash := argon2.IDKey([]byte(password), salt, passes, memKiB, threads, keyLen)
	return fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s",
		argon2.Version, memKiB, passes, threads,
		base64.RawStdEncoding.EncodeToString(salt),
		base64.RawStdEncoding.EncodeToString(hash),
	), nil
}

func VerifyPassword(password, encoded string) (bool, error) {
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[1] != "argon2id" {
		return false, fmt.Errorf("invalid argon2id PHC string")
	}
	var version int
	var m, t uint32
	var p uint8
	if _, err := fmt.Sscanf(parts[2], "v=%d", &version); err != nil {
		return false, err
	}
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &m, &t, &p); err != nil {
		return false, err
	}
	salt, err := base64.RawStdEncoding.DecodeString(parts[4])
	if err != nil {
		return false, err
	}
	expected, err := base64.RawStdEncoding.DecodeString(parts[5])
	if err != nil {
		return false, err
	}
	actual := argon2.IDKey([]byte(password), salt, t, m, p, uint32(len(expected)))
	return subtle.ConstantTimeCompare(actual, expected) == 1, nil
}
```

#### Python (`argon2-cffi`)

```python
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

# OWASP Option B (19 MiB, t=2, p=1) tuned upward as needed for 100-300 ms
ph = PasswordHasher(
    time_cost=2,
    memory_cost=19456,
    parallelism=1,
    hash_len=32,
    salt_len=16,
)

encoded_hash = ph.hash("correct-horse-battery-staple")

try:
    ph.verify(encoded_hash, "correct-horse-battery-staple")
    if ph.check_needs_rehash(encoded_hash):
        # Re-hash with updated cost parameters and persist to DB
        encoded_hash = ph.hash("correct-horse-battery-staple")
except VerifyMismatchError:
    raise ValueError("Invalid credentials")
```

#### Rust (`argon2` crate)

```rust
use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Algorithm, Argon2, Params, Version,
};

pub fn hash_password(password: &[u8]) -> Result<String, argon2::password_hash::Error> {
    // OWASP Option A: 47104 KiB (46 MiB), t=1, p=1 (tune t upward toward 100-300 ms)
    let params = Params::new(47_104, 1, 1, Some(32))?;
    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);
    let salt = SaltString::generate(&mut OsRng);
    Ok(argon2.hash_password(password, &salt)?.to_string())
}

pub fn verify_password(password: &[u8], phc_hash: &str) -> Result<bool, argon2::password_hash::Error> {
    let parsed = PasswordHash::new(phc_hash)?;
    Ok(Argon2::default().verify_password(password, &parsed).is_ok())
}
```

#### Node.js (`argon2` npm package)

```javascript
import argon2 from "argon2";

// OWASP Option B: 19 MiB (19456 KiB), t=2, p=1
const ARGON2_OPTS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  hashLength: 32,
};

export async function hashPassword(password) {
  return argon2.hash(password, ARGON2_OPTS);
}

export async function verifyPassword(hash, password) {
  return argon2.verify(hash, password);
}
```

*(Note: Node.js 24+ also exposes `crypto.argon2` natively in `node:crypto`, though the `argon2` package remains the most portable way to emit and verify standard PHC strings across Node LTS releases.)*

<p class="mfig-source-note"><strong>References &amp; Specifications:</strong> <a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Password Storage Cheat Sheet</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2" target="_blank" rel="noopener noreferrer">OWASP PBKDF2 FIPS Guidance</a> · <a href="https://www.rfc-editor.org/rfc/rfc9106" target="_blank" rel="noopener noreferrer">RFC 9106: Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications</a> · <a href="https://pages.nist.gov/800-63-4/sp800-63b/authenticators/#passwordver" target="_blank" rel="noopener noreferrer">NIST SP 800-63B-4 (Sec. 3.1.1.2)</a> · <a href="https://pages.nist.gov/800-63-3/sp800-63b.html" target="_blank" rel="noopener noreferrer">NIST SP 800-63B (Rev. 3)</a> · <a href="https://csrc.nist.gov/pubs/sp/800/132/final" target="_blank" rel="noopener noreferrer">NIST SP 800-132</a> · <a href="https://csrc.nist.gov/pubs/fips/140-3/final" target="_blank" rel="noopener noreferrer">FIPS 140-3</a> · <a href="https://github.com/P-H-C/phc-winner-argon2" target="_blank" rel="noopener noreferrer">P-H-C/phc-winner-argon2</a> · <a href="https://www.password-hashing.net/" target="_blank" rel="noopener noreferrer">Password Hashing Competition (PHC)</a></p>
