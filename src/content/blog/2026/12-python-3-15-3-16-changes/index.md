---
title: "What's New in Python 3.15 & 3.16: Lazy Imports, Tachyon, None-Coalescing, and Performance"
description: "Complete guide as of December 19, 2026 covering stable Python 3.15.3 (PEP 810 lazy imports, PEP 814 frozendict, PEP 799 Tachyon profiler, JIT & Win64 tail-call speedups) and draft Python 3.16.0a3 (PEP 824 ??, regex set ops, TLS ECH, 30× uuid7)."
pubDate: 2026-12-19T13:35:00+01:00
category: "Python"
tags: ["Python", "Python 3.15", "Python 3.15.3", "Python 3.16", "Python 3.16.0a3", "PEP 810", "PEP 814", "PEP 686", "PEP 799", "Tachyon", "PEP 824", "JIT", "Free-Threading", "Performance"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for What's New in Python 3.15 and 3.16 highlighting PEP 810 lazy imports, Tachyon profiling, and PEP 824 none-coalescing"
---

# What's New in Python 3.15 & 3.16: Lazy Imports, Tachyon, None-Coalescing, and Performance

As of **December 19, 2026**, Python developers sit at a clear two-track milestone. **Python 3.15** is production-ready: `3.15.0` shipped on **October 9, 2026**, its latest bugfix release **`3.15.3`** landed on **December 8, 2026**, and security fixes will continue through **October 2031**. Meanwhile, **Python 3.16** is in early alpha (`3.16.0a3`, released **December 15, 2026**), with its Beta 1 feature freeze expected on **May 4, 2027**, final `3.16.0` on **October 5, 2027**, and security fixes through **October 2032**. This guide separates **stable features shipped in Python 3.15** from **draft changes already merged in Python 3.16.0a3**, pairs them with official benchmarks and Tachyon visualizations, and ends with a practical upgrade checklist.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.15 — Python 3.15.3 documentation</a> · <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.16 — Python 3.16.0a3 documentation</a> · <a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790 – Python 3.15 Release Schedule</a> · <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826 – Python 3.16 Release Schedule</a></p>

## Release Timeline: Stable 3.15 vs. Alpha 3.16

Before adopting new syntax or planning runtime upgrades, keep the release status of both branches distinct. Python 3.15 features are locked and safe for production evaluation today, whereas Python 3.16 items reflect `3.16.0a3` and may still evolve before the Beta 1 feature freeze.

| Attribute | Python 3.15 (Stable) | Python 3.16 (Early Alpha) |
| :--- | :--- | :--- |
| **Current version (2026-12-19)** | `3.15.3` (released 2026-12-08) | `3.16.0a3` (released 2026-12-15) |
| **Initial GA (General Availability) / Feature Freeze** | `3.15.0` shipped 2026-10-09 | Beta 1 freeze expected 2027-05-04 |
| **Final Release** | Shipped (bugfix phase active) | `3.16.0` expected 2027-10-05 |
| **Security Support Until** | October 2031 | October 2032 |
| **Release Schedule PEP (Python Enhancement Proposal)** | [PEP 790](https://peps.python.org/pep-0790/) | [PEP 826](https://peps.python.org/pep-0826/) |
| **Recommended Use** | Production upgrades and new services | CI (Continuous Integration) compatibility testing and early exploration |

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-316-timeline.svg" alt="Release timeline comparing Python 3.15 stable milestones (3.15.0 on 2026-10-09, 3.15.3 on 2026-12-08, EOL Oct 2031) and Python 3.16 alpha milestones (3.16.0a3 on 2026-12-15, Beta 1 2027-05-04, final 2027-10-05, EOL Oct 2032)" width="960" height="340" loading="eager" />
  <figcaption>Figure 1 — Python 3.15 and 3.16 release schedules as of December 19, 2026. Solid markers represent shipped releases; dashed markers indicate planned milestones. Sources: <a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790</a> and <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826</a>.</figcaption>
</figure>

## Python 3.15: Stable Highlights Shipped in Production

Python 3.15 focuses on faster startup, safer defaults, native statistical profiling, and stronger C **API** (Application Programming Interface) foundations for free-threaded Python (builds without the **GIL**, Global Interpreter Lock).

### Explicit Lazy Imports (PEP 810)

Command-line tools and large applications often spend hundreds of milliseconds importing modules they never execute on a given invocation. [PEP 810](https://peps.python.org/pep-0810/) introduces explicit, opt-in **lazy imports** using the new `lazy` soft keyword:

```python
lazy import json
lazy from pathlib import Path

def load_config(raw: str) -> dict:
    # `json` is loaded only when first referenced here
    return json.loads(raw)

def read_text(path: str) -> str:
    return Path(path).read_text(encoding="utf-8")
```

When Python encounters a lazy import, it binds a lightweight `types.LazyImportType` proxy in the module namespace instead of executing the target module immediately. On the first attribute access or reference, Python reifies (loads and caches) the module transparently. Key design details:

- **Module-scope restriction:** `lazy import` and `lazy from` are allowed only at module top level (not inside functions, classes, or `try`/`except` blocks).
- **Dual-site tracebacks:** If loading fails later, Python reports both where the `lazy import` was declared and where the name was first accessed, making debugging straightforward.
- **Global policy controls:** Operators can override behavior with `-X lazy_imports={all|normal}` or the `PYTHON_LAZY_IMPORTS` environment variable, programmatically via `sys.set_lazy_imports()`, or declaratively per module with `__lazy_modules__`.

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-lazy-import-flow.svg" alt="Flow diagram contrasting eager imports with PEP 810 lazy imports via types.LazyImportType proxy, first-use reification, and dual-site tracebacks on error" width="960" height="360" loading="lazy" />
  <figcaption>Figure 2 — How PEP 810 explicit lazy imports defer module loading using <code>types.LazyImportType</code> proxies until first reference, while preserving dual-site tracebacks if reification fails. Source: <a href="https://peps.python.org/pep-0810/" target="_blank" rel="noopener noreferrer">PEP 810</a>.</figcaption>
</figure>

### Built-in Immutable Mapping, Sentinels, and UTF-8 Default

Four ergonomics and safety PEPs make everyday Python code cleaner without third-party helpers:

- **`frozendict` ([PEP 814](https://peps.python.org/pep-0814/)):** A built-in immutable mapping that inherits directly from `object` (not `dict`). It is hashable when all keys and values are hashable, supports order-insensitive equality against other mappings, and is accepted across the standard library where read-only mappings are expected.
- **Sentinel values ([PEP 661](https://peps.python.org/pep-0661/)):** A built-in `sentinel` type replaces ad-hoc `object()` placeholders with self-describing, picklable, cleanly typed sentinel singletons distinct from `None`.
- **UTF-8 (8-bit Unicode Transformation Format) mode by default ([PEP 686](https://peps.python.org/pep-0686/)):** Text I/O now defaults to UTF-8 regardless of the operating system locale. Teams integrating with legacy locale encodings can still opt out via `PYTHONUTF8=0`, `-X utf8=0`, or passing `encoding="locale"` explicitly.
- **Unpacking in comprehensions ([PEP 798](https://peps.python.org/pep-0798/)):** List, set, dict, and generator comprehensions now support `*` and `**` unpacking directly.

```python
from types import MappingProxyType  # still available, but frozendict is now built in

# PEP 814: immutable, hashable built-in mapping
DEFAULT_HEADERS = frozendict({"accept": "application/json", "user-agent": "py315"})

# PEP 661: self-describing sentinel value
MISSING = sentinel("MISSING")

def fetch_setting(config: frozendict, key: str, default=MISSING):
    return config.get(key, default)

# PEP 798: unpacking directly inside comprehensions
nested_lists = [[1, 2], [3, 4], [5]]
flat_list = [*chunk for chunk in nested_lists]            # [1, 2, 3, 4, 5]
merged_set = {*group for group in ({1, 2}, {2, 3})}       # {1, 2, 3}
merged_dict = {**part for part in ({"a": 1}, {"b": 2})}   # {"a": 1, "b": 2}
gen_flat = (*chunk for chunk in nested_lists)             # lazy generator
```

### Built-in Profiling Package and Tachyon (PEP 799)

[PEP 799](https://peps.python.org/pep-0799/) reorganizes Python's profiling tools under a dedicated `profiling` package and introduces **Tachyon** (`profiling.sampling`), a low-overhead statistical sampling profiler capable of sampling up to **1,000,000 Hz (1 MHz)**. Because Tachyon reads stack frames externally without instrumenting every Python function call, it can profile running production processes with minimal distortion:

- **Subcommands:** `attach` (connect to a live **PID**, Process ID), `run` (launch and profile a script/module), and `dump` (inspect saved profiles).
- **Sampling modes (`--mode`):** `wall`, `cpu`, `gil`, and `exception`.
- **Output & analysis flags:** `--flamegraph`, `--heatmap`, `--gecko`, `--live`, `--async-aware`, and `--opcodes`.
- **Legacy migration:** `cProfile` has been relocated to `profiling.tracing`, and the pure-Python `profile` module is deprecated for removal in **Python 3.17**.

```bash
# Attach Tachyon to a running process and emit an interactive flamegraph HTML
python -m profiling.sampling attach --mode cpu --flamegraph -o cpu-flame.html 12345

# Run a script with async-aware wall-clock profiling and save a heatmap
python -m profiling.sampling run --mode wall --async-aware --heatmap -o heat.html app.py
```

<figure class="mfig">
  <img src="/images/python-3-15-3-16/tachyon-flamegraph.avif" alt="Official Python 3.15 Tachyon statistical sampling profiler flamegraph visualization showing stacked function call widths proportional to sample count" width="1200" height="429" loading="lazy" />
  <figcaption>Figure 3 — Official Tachyon (<code>profiling.sampling</code>) flamegraph output showing call-stack width proportional to sampled execution time. Source: <a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a>.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/python-3-15-3-16/tachyon-heatmap.avif" alt="Official Python 3.15 Tachyon statistical sampling profiler source-code heatmap highlighting hot execution lines by sample intensity" width="1128" height="219" loading="lazy" />
  <figcaption>Figure 4 — Official Tachyon line-level heatmap output highlighting execution hotspots directly against source lines. Source: <a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a>.</figcaption>
</figure>

### Standard Library, Typing, C API, and Free-Threading

Beyond headline language features, Python 3.15 deepens platform packaging, static typing, and the C extension ecosystem:

- **Standard library & packaging:** [PEP 791](https://peps.python.org/pep-0791/) adds `math.integer` for integer-specific mathematics functions. Unicode support advances to **Unicode 17.0.0**. [PEP 829](https://peps.python.org/pep-0829/) introduces `.start` files to replace executing arbitrary `import` lines inside `.pth` files during site initialization.
- **Typing improvements:** [PEP 728](https://peps.python.org/pep-0728/) adds `closed` and `extra_items` to `TypedDict`; [PEP 747](https://peps.python.org/pep-0747/) introduces `typing.TypeForm[T]` for annotating type-expression objects; and [PEP 800](https://peps.python.org/pep-0800/) adds `@typing.disjoint_base` to help type checkers reason about mutually incompatible base classes.
- **C API & ABI (Application Binary Interface):** [PEP 803](https://peps.python.org/pep-0803/) establishes **`abi3t`**, a stable ABI for free-threaded builds, paired with [PEP 793](https://peps.python.org/pep-0793/) (`PyModExport_*` module entry points) and [PEP 820](https://peps.python.org/pep-0820/) (`PySlot` type-creation API). [PEP 782](https://peps.python.org/pep-0782/) adds `PyBytesWriter`, and [PEP 788](https://peps.python.org/pep-0788/) guards C API calls during interpreter finalization.
- **Observability, binaries & allocator:** [PEP 831](https://peps.python.org/pep-0831/) preserves **frame pointers by default** so native profilers (`perf`, eBPF, Instruments) can unwind Python and C stacks together cleanly. Official macOS installers now ship **free-threaded builds enabled by default**, official 64-bit Windows binaries use the **tail-calling interpreter** (dispatches bytecode handlers via tail calls to reduce branch mispredictions; compiled with **MSVC** 18 / Microsoft Visual C++ in Visual Studio 2026), and **`mimalloc`** becomes the default allocator for `PyMem_RawMalloc()`.

### Python 3.15 Benchmarks and Security Updates (3.15.2 / 3.15.3)

Official `pyperformance` and microbenchmark numbers reported in the Python 3.15 release notes show measurable gains across both interpreter tiers and C-accelerated stdlib modules:

- **Experimental JIT (Just-In-Time) compiler:** Upgraded to **LLVM 21** (Low Level Virtual Machine compiler infrastructure) with a tracing frontend, basic register allocation, and reference-count elimination—delivering **7–8%** geometric mean speedup (multiplicative average across the `pyperformance` suite) on x86-64 Linux and **11–12%** on AArch64 macOS.
- **Windows 64-bit tail-calling interpreter:** Built with MSVC 18 (VS 2026 18.1.1) and measured on a Ryzen 7 5800X, delivering **15–20%** geometric mean speedup (ranging from **14%** on large libraries up to **40%** on small long-running scripts).
- **`base64` module:** **2× faster encoding** and **3× faster decoding**. Ascii85, Base85, Z85, and Base32 are rewritten in C, achieving **~100× faster** throughput (with **~100× less memory** for Ascii85/Base85/Z85).
- **`csv.Sniffer.sniff()`:** Up to **1.6× faster** dialect detection.
- **Point-release fixes to note:** **`3.15.2`** updated `ssl` to reject compromised **eMudhra** intermediate **CA** (Certificate Authority) keys (**CVE 2026-115557**, Common Vulnerabilities and Exposures). **`3.15.3`** ensures `Py_INCREF` and `Py_DECREF` (reference-counting operations) are emitted as function calls across all limited C API versions.

## Python 3.16 (Alpha 3): Early Look at What's Next

> **Draft alpha notice:** Everything in this section reflects **`Python 3.16.0a3`** (released December 15, 2026). Features and deprecations may change before the Beta 1 feature freeze expected on **May 4, 2027**. Do not deploy alpha builds to production.

### None-Coalescing Operators (PEP 824)

Accepted as Final on **November 24, 2026**, [PEP 824](https://peps.python.org/pep-0824/) adds the none-coalescing operator **`??`**. Unlike Python's logical `or` operator—which falls back on *any* falsy value (`0`, `""`, `[]`, `False`)—`??` checks strictly for `None` and short-circuits evaluation of the right-hand side:

```python
def resolve_timeout(configured: int | None) -> int:
    # With `or`, configured=0 would be wrongly overwritten with 30!
    wrong = configured or 30
    # With `??` (PEP 824), only None triggers the fallback:
    return configured ?? 30

assert resolve_timeout(0) == 0        # falsy int preserved
assert resolve_timeout(None) == 30    # None falls back to 30
assert ("" ?? "guest") == ""          # empty string preserved
assert ([] ?? ["default"]) == []      # empty list preserved
```

### Regular Expressions, TLS ECH, and Stdlib Additions

- **`re` regex upgrades:** Adds **UTS #18** (Unicode Technical Standard #18: Unicode Regular Expressions) character-set operations—difference `[A--B]`, intersection `[A&&B]`, and union `[A||B]`—plus nested character classes such as `[a-z--[aeiou]]` and Unicode property escapes `\p{...}` / `\P{...}` (e.g., matching Unicode letters or scripts cleanly without third-party `regex`).
- **`ssl` Encrypted Client Hello (ECH):** Adds support for **ECH** (Encrypted Client Hello) in **TLS** (Transport Layer Security) when built against **OpenSSL 4.0+**, encrypting sensitive handshake metadata such as the target server hostname (SNI, Server Name Indication).
- **Unicode 18.0.0 & stdlib ergonomics:** Advances Unicode data to **18.0.0**; adds `stop_exception` support to `iter()` and `aiter()`; adds `ZipFile.remove()` and `ZipFile.repack()` for modifying archives cleanly; turns `concurrent.interpreters.Interpreter` into a context manager; and removes the unused `DELETE_DEREF` bytecode instruction.

### Performance Already Merged in 3.16.0a3

Even at Alpha 3, three targeted optimizations have already landed with striking measured speedups:

| Workload / Operation | Speedup / Change in `3.16.0a3` | Underlying Change |
| :--- | :--- | :--- |
| `uuid.uuid7()` (Universally Unique Identifier v7) | **29.64× faster** | New C implementation in `_uuid` |
| `uuid.uuid4()` | **15.01× faster** | New C implementation in `_uuid` |
| `uuid.UUID(str)` | **6.76× faster** | C-accelerated hex/string parsing |
| `str(uuid)` | **6.66× faster** | C-accelerated formatting |
| `uuid.UUID(bytes)` | **5.16× faster** | C-accelerated construction |
| `ast.parse()` (Abstract Syntax Tree) | **~16% faster**, **52% less memory** | Inline attributes with shared keys |
| `async_generators` (`pyperformance`) | **~30% faster** | Interpreter optimization for async gen paths |

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-316-benchmarks.svg" alt="Horizontal bar chart comparing official Python 3.15 benchmarks (JIT Linux/macOS, Win64 tail-call, base64 encode/decode, csv.Sniffer) and Python 3.16.0a3 benchmarks (uuid4, uuid7, UUID parsing, ast.parse, async_generators)" width="960" height="400" loading="lazy" />
  <figcaption>Figure 5 — Summary of official reported speedups across Python 3.15 and Python 3.16.0a3. Scales reflect geometric-mean runtime speedups (JIT, Win64 tail-call, <code>async_generators</code>, <code>ast.parse()</code>) and targeted stdlib microbenchmarks (<code>base64</code>, <code>csv.Sniffer</code>, <code>uuid</code>). Sources: <a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">Python 3.15 What's New</a> and <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">Python 3.16 What's New</a>.</figcaption>
</figure>

### Platform Support and Key Removals in 3.16.0a3

Build portability expands across Apple platforms: `3.16.0a3` adds build support for **tvOS**, **watchOS**, and **visionOS** (note: these are not yet [PEP 11](https://peps.python.org/pep-0011/) supported tiers), plus free-threaded and debug build configurations on **iOS**. Meanwhile, the bundled copy of **`libmpdec`** has been removed, so builders must link against a system `libmpdec` library.

The following deprecated APIs have already been **removed** in `3.16.0a3`:

| Removed API / Feature | Replacement / Action Needed |
| :--- | :--- |
| `asyncio` event loop policy system & `asyncio.iscoroutinefunction()` | Use `inspect.iscoroutinefunction()` and custom `loop_factory` arguments |
| `_pyio` module | Use the standard `io` module |
| `array` `'u'` format code | Use `'w'` (`Py_UCS4`) format code |
| `annotationlib.ForwardRef._evaluate()` | Use public `annotationlib` evaluation helpers |
| `shutil.ExecError` | Catch `OSError` / `subprocess.SubprocessError` |
| `sys._enablelegacywindowsfsencoding()` | Rely on standard UTF-8 filesystem encoding |
| `sysconfig.expand_makefile_vars()` | Use supported `sysconfig.get_config_vars()` workflows |
| `tarfile.TarFile.tarfile` | Avoid accessing the removed internal attribute |
| `ElementTree.write_c14n()` | Use maintained canonicalization utilities |

## Practical Upgrade Checklist: 3.15.3 Today vs. 3.16.0 Tomorrow

Use this static checklist to plan your upgrade path cleanly without guessing which changes are production-safe today:

| Area | Action for Python 3.15.3 (Today) | Preparation for Python 3.16.0 (2027) |
| :--- | :--- | :--- |
| **Deployment target** | Safe to upgrade staging and production after verifying third-party wheel availability (`abi3t` / free-threaded where needed) | Add `3.16.0a3` as an *allow-failure* CI matrix job to catch early breakage |
| **Security & C API** | Upgrade straight to **`3.15.3`** to pick up the `3.15.2` eMudhra CA block (CVE 2026-115557) and `3.15.3` limited-API `Py_INCREF`/`Py_DECREF` fix | Verify build pipelines provide system `libmpdec` if compiling CPython from source |
| **Startup & performance** | Convert heavy **CLI** (Command-Line Interface) / optional imports to `lazy import` (PEP 810); test Windows 64-bit tail-call binaries and opt-in JIT | Avoid premature micro-optimizing `uuid` or `ast.parse()`—benchmark again on 3.16 |
| **Encoding & I/O** | Run tests with UTF-8 default active (PEP 686); explicitly pass `encoding="locale"` or `PYTHONUTF8=0` only where legacy systems require it | Confirm zero reliance on removed `sys._enablelegacywindowsfsencoding()` or `_pyio` |
| **Observability** | Replace ad-hoc sampling setups with **Tachyon** (`profiling.sampling`); migrate away from `profile` before Python 3.17 | Keep frame pointers enabled (`PEP 831`) in native production builds |
| **Async & removals** | Start auditing `asyncio` event loop policy calls and `asyncio.iscoroutinefunction()` | Remove remaining uses of all 9 deleted APIs listed above before Beta 1 (2027-05-04) |

Whether you adopt **Python 3.15.3** this quarter for explicit lazy imports, Tachyon profiling, and faster Win64/stdlib execution, or start flagging **Python 3.16.0a3** incompatibilities in CI ahead of `??` and `30×` faster `uuid7()`, keeping the two tracks clearly separated saves both upgrade surprises and rewrite churn.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.15 — Python 3.15.3 documentation</a> · <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.16 — Python 3.16.0a3 documentation</a> · <a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a> · <a href="https://www.python.org/downloads/release/python-3150/" target="_blank" rel="noopener noreferrer">Python Release Python 3.15.0</a> · <a href="https://www.python.org/downloads/release/python-3153/" target="_blank" rel="noopener noreferrer">Python Release Python 3.15.3</a> · <a href="https://www.python.org/downloads/release/python-3160a3/" target="_blank" rel="noopener noreferrer">Python Release Python 3.16.0a3</a> · <a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790 – Python 3.15 Release Schedule</a> · <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826 – Python 3.16 Release Schedule</a> · <a href="https://peps.python.org/pep-0661/" target="_blank" rel="noopener noreferrer">PEP 661</a> · <a href="https://peps.python.org/pep-0686/" target="_blank" rel="noopener noreferrer">PEP 686</a> · <a href="https://peps.python.org/pep-0728/" target="_blank" rel="noopener noreferrer">PEP 728</a> · <a href="https://peps.python.org/pep-0747/" target="_blank" rel="noopener noreferrer">PEP 747</a> · <a href="https://peps.python.org/pep-0782/" target="_blank" rel="noopener noreferrer">PEP 782</a> · <a href="https://peps.python.org/pep-0788/" target="_blank" rel="noopener noreferrer">PEP 788</a> · <a href="https://peps.python.org/pep-0791/" target="_blank" rel="noopener noreferrer">PEP 791</a> · <a href="https://peps.python.org/pep-0793/" target="_blank" rel="noopener noreferrer">PEP 793</a> · <a href="https://peps.python.org/pep-0798/" target="_blank" rel="noopener noreferrer">PEP 798</a> · <a href="https://peps.python.org/pep-0799/" target="_blank" rel="noopener noreferrer">PEP 799</a> · <a href="https://peps.python.org/pep-0800/" target="_blank" rel="noopener noreferrer">PEP 800</a> · <a href="https://peps.python.org/pep-0803/" target="_blank" rel="noopener noreferrer">PEP 803</a> · <a href="https://peps.python.org/pep-0810/" target="_blank" rel="noopener noreferrer">PEP 810</a> · <a href="https://peps.python.org/pep-0814/" target="_blank" rel="noopener noreferrer">PEP 814</a> · <a href="https://peps.python.org/pep-0820/" target="_blank" rel="noopener noreferrer">PEP 820</a> · <a href="https://peps.python.org/pep-0824/" target="_blank" rel="noopener noreferrer">PEP 824</a> · <a href="https://peps.python.org/pep-0829/" target="_blank" rel="noopener noreferrer">PEP 829</a> · <a href="https://peps.python.org/pep-0831/" target="_blank" rel="noopener noreferrer">PEP 831</a></p>
