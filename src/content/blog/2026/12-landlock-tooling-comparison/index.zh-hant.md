---
title: "Landlock 與輕量沙箱工具選型比較：landrun、PyPI landlock、sandboxer、Rust crate 與 minijail／nsjail"
description: "獨立、實戰導向的 Linux 輕量沙箱工具橫向比較：深入解析 landrun（Go CLI）、PyPI landlock、核心範例 sandboxer.c、landlock-lsm/rust-landlock 與 minijail／nsjail 在 ABI 支援度、映像檔體積、AppArmor userns 限制與 Python 容器架構下的取捨與選型指南。"
pubDate: 2026-12-07T17:45:04+01:00
category: "Systems"
tags: ["Landlock", "Linux", "Sandboxing", "Python", "Rust", "Containers"]
keywords: ["Landlock LSM", "Linux 安全", "Container Sandbox", "landrun", "nsjail", "minijail", "Python 沙箱", "AppArmor", "資安工程師", "平台工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: ./cover.webp
cardImageAlt: "Landlock 與輕量沙箱工具選型比較封面：呈現 landrun、PyPI landlock、sandboxer.c、rust-landlock 與 minijail／nsjail 的對比矩陣"
---

# Landlock 與輕量沙箱工具選型比較：landrun、PyPI landlock、sandboxer、Rust crate 與 minijail／nsjail

在容器化工作負載、AI Agent 工具執行器或文件轉檔服務中，我們經常需要對單一子程序（例如執行外部轉換器、使用者腳本或第三方 CLI）施加**最小權限的檔案系統與網路隔離**。傳統直覺會想到 `chroot`、Linux Namespaces 或 `minijail`／`nsjail`，但在非特權容器與現代 Ubuntu／Debian 主機上，這類機制往往受限於 `CAP_SYS_ADMIN` 權限或被 AppArmor 封鎖的非特權使用者命名空間（unprivileged user namespaces）。

**Landlock LSM**（自 Linux 5.13 起納入核心）提供了一種截然不同的解法：任何**非特權程序**都可以透過三個核心系統呼叫（`landlock_create_ruleset`、`landlock_add_rule`、`landlock_restrict_self`），為自身與後續子程序套用不可逆（irreversible ratchet）的檔案系統、TCP 網路與程序範圍隔離規則，完全不需要 root 權限或掛載命名空間。不過，Landlock 本身是低階系統呼叫介面——工程團隊在實戰中真正要面對的，是如何挑選合適的使用者空間工具或語言封裝。本文獨立整理並比較目前五種最常見的選擇：**`landrun`（Go CLI）**、**`landlock`（PyPI 套件）**、**`sandboxer`（Linux 核心 C 範例）**、**`landlock`（Rust crate）**，以及傳統命名空間代表 **`minijail`／`nsjail`**。

<p class="mfig-source-note"><span class="mfig-source-label">官方專案與文件</span> <a href="https://docs.kernel.org/userspace-api/landlock.html">Landlock: unprivileged access control — Linux Kernel Documentation</a> · <a href="https://github.com/Zouuup/landrun">Zouuup/landrun</a> · <a href="https://pypi.org/project/landlock/">landlock · PyPI</a> · <a href="https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/samples/landlock/sandboxer.c">samples/landlock/sandboxer.c</a> · <a href="https://github.com/landlock-lsm/rust-landlock">landlock-lsm/rust-landlock</a> · <a href="https://google.github.io/minijail/">Minijail</a> · <a href="https://github.com/google/nsjail">google/nsjail</a></p>

---

## 1. 五大工具總覽：生態系橫向比較

在深入每個工具的細節與程式碼範例之前，先從執行模型、Landlock ABI 支援範圍、映像檔額外負擔、主機 `userns` 相容性與生產環境定位五個維度，一次看清整體版圖：

<figure class="fig">
  <img src="/images/landlock-tooling-comparison/svg01-landlock-ecosystem-matrix.svg" alt="Landlock 與 Linux 輕量沙箱工具生態系比較矩陣：涵蓋 landrun、PyPI landlock、sandboxer.c、rust-landlock 與 minijail/nsjail 的執行模型、ABI 支援、映像檔體積與容器相容性" width="960" height="480" loading="lazy" />
  <figcaption>圖 1：五大輕量沙箱工具的生態系橫向比較矩陣——對比執行模型、ABI 涵蓋度、產物負擔與非特權容器相容性。</figcaption>
</figure>

| 工具名稱 | 類型 | ABI／隔離範圍 | 映像檔額外負擔 | AppArmor `userns` 影響 | 適用場景 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`landrun`** | Go CLI 包裝器 | 基於 `go-landlock`，支援至 **ABI v11**（檔案、TCP、部分執行與環境清理，含 `--best-effort` 降級） | 多放入一個 **~6 MB** 靜態執行檔（零執行期相依） | **無影響**（不依賴使用者命名空間） | Python／Node／Shell 團隊直接隔離外部 CLI 或子程序，零程式碼入侵 |
| **`landlock` (PyPI)** | 純 Python 套件（`Edward-Knight/landlock`） | 僅支援 **ABI v1–v3 與 v5**（缺 v4 TCP 網路限制、v6 信號／抽象 Socket 隔離、v7 稽核） | 僅多一個小型純 Python 套件（數十 KB） | **無影響**（不依賴使用者命名空間） | 僅需基礎檔案讀寫限制、無法在映像檔放入額外二進位檔的純 Python 腳本 |
| **`sandboxer` (`sandboxer.c`)** | Linux 核心原始碼附帶 C 範例 | 隨核心原始碼版本支援主機核心 ABI（透過環境變數指定 FS 與 TCP 規則） | 需從核心原始碼自行編譯小型 C 執行檔 | **無影響**（純 Landlock） | 驗證測試環境的核心 Landlock ABI 支援度與最小 PoC；**不適合直接上線** |
| **`landlock` (Rust crate)** | Rust 官方函式庫（`landlock-lsm/rust-landlock`） | 支援 **ABI v1–v10**，`CompatLevel::BestEffort` / `HardRequirement` | Rust 原生專案零額外檔案；Python 團隊需打包為 PyO3 擴充或獨立執行檔 | **無影響**（純 Landlock） | Rust 服務、系統工具、或願意維護 PyO3／Rust 輔助二進位檔的高要求團隊 |
| **`minijail` / `nsjail`** | 完整沙箱 CLI（C / C++） | Linux Namespaces（`user`/`mnt`/`pid`/`net`）+ `seccomp-BPF` + `rlimit` / `cgroup` | 需安裝 C/C++ 二進位檔與共用函式庫（或較複雜的靜態編譯） | **高風險**：`CLONE_NEWUSER` 在 Ubuntu 24.04+ 預設被 AppArmor 擋下（`EACCES`） | 擁有主機控制權或 VM 環境，需要 PID/掛載樹隔離與系統呼叫白名單的強隔離場景 |

---

## 2. 執行模型的根本差異：CLI 包裝器、行程內 API 與命名空間沙箱

選型時最容易忽略的並非語法，而是**規則套用的時機與行程邊界**。五個工具其實分屬三種截然不同的執行模型：

<figure class="fig">
  <img src="/images/landlock-tooling-comparison/svg02-cli-wrapper-vs-in-process-api.svg" alt="三種執行模型對比圖：CLI 包裝器（landrun/sandboxer）僅鎖定子程序、行程內 API（PyPI landlock/rust-landlock）對自身施加不可逆限制、命名空間沙箱（minijail/nsjail）依賴 CLONE_NEWUSER" width="960" height="480" loading="lazy" />
  <figcaption>圖 2：三種執行模型對比——CLI 包裝器在 <code>execve</code> 前只鎖定子程序；行程內 API 會對呼叫端自身永久降權；命名空間沙箱則會觸發 <code>CLONE_NEWUSER</code> 權限檢查。</figcaption>
</figure>

- **CLI 包裝器（`landrun`、`sandboxer`）：** 主程序（例如 Python worker 或 Agent 協調器）完全保持原有權限，透過 `subprocess` 啟動包裝器；包裝器在 `execve` 目標執行檔之前套用 Landlock 規則，因此**只有該次子程序被關進沙箱**，主程序可以繼續安全地處理下一個任務或寫入結果。
- **行程內 API（PyPI `landlock`、Rust `landlock` crate）：** 若在主行程直接呼叫 `restrict_self`，**整個主行程會被永久降權且無法復原**；若只想隔離特定任務，呼叫端必須自己 `fork()` 出子行程（或搭配 `preexec_fn`），在子行程中呼叫 API 後再執行目標邏輯。
- **命名空間沙箱（`minijail`、`nsjail`）：** 透過 `clone()` 建立獨立的 User、Mount、PID 與 Network Namespace，隔離層級涵蓋行程樹與系統呼叫（seccomp-BPF），但也因此高度依賴核心對非特權 `CLONE_NEWUSER` 的放行政策。

---

## 3. 逐一實戰評析與精簡範例

### 3.1 `landrun`（Go CLI）：Python 與任意執行檔最順手的零入侵選擇

[`Zouuup/landrun`](https://github.com/Zouuup/landrun) 是以 Go 撰寫的 Landlock CLI 包裝器，底層使用 `go-landlock`（支援至 **ABI v11**）。它的設計哲學非常直覺：用接近容器掛載參數的旗標（`--rox`、`--rw`、`--ro`、`--rwx`、`--add-exec`、`--ldd`、`--env`、`--best-effort`）描述子程序能碰觸的資源，然後直接 `execve` 目標命令。

對於 Python 或 Node.js 開發的後端服務來說，`landrun` 的最大優勢是**零程式碼入侵**——不需要改寫業務邏輯，也不用處理跨語言 FFI，只要把原本的外部指令包一層即可：

```bash
landrun \
  --best-effort \
  --ldd \
  --rox /usr --rox /lib --rox /lib64 \
  --ro /etc/ld.so.cache \
  --rw /work/job-x \
  --env PATH=/usr/bin:/bin \
  -- officecli convert /work/job-x/input.docx --out /work/job-x/output.pdf
```

上述參數中幾個關鍵設計非常貼近實務：

- `--rox`（Read + Execute）與 `--rw`（Read + Write）直接對應最常見的系統執行環境與工作目錄需求，也支援 `--ro`（唯讀資料）與 `--rwx`（需同時寫入與執行的暫存目錄）。
- `--ldd` 會自動分析目標執行檔相依的動態連結函式庫（shared libraries），省去手動逐一放行 `/lib/x86_64-linux-gnu/...` 的麻煩；搭配 `--add-exec` 則可將執行檔本身加入可執行白名單。
- `--env` 用於清理並只傳入必要環境變數，避免父程序的雲端金鑰或資料庫連線字串洩漏給不可信子程序。
- `--best-effort` 能在較舊核心上自動降級至主機支援的最高 ABI，兼顧可攜性。

**唯一代價：** 容器映像檔（Dockerfile）裡需要額外放入一個約 **6 MB** 的 `landrun` 靜態編譯執行檔（零外部函式庫相依）。在大多數數百 MB 至數 GB 的 Python／文件處理映像檔中，這筆體積開銷幾乎可以忽略。

---

### 3.2 `landlock`（PyPI Python 套件）：純 Python 的便利與 ABI 落後現實

PyPI 上的 [`landlock`](https://pypi.org/project/landlock/) 套件（GitHub 為 `Edward-Knight/landlock`）將 Landlock 系統呼叫封裝成簡潔的 Python API，優點是直接 `pip install landlock` 即可使用，**不用在容器映像檔裡多塞一個外部執行檔**：

```python
from landlock import Ruleset

rs = Ruleset()
rs.allow(".")  # 僅允許目前工作目錄的基礎讀寫規則
rs.apply()
```

然而，這個套件在實務上存在一個明顯瓶頸：**維護者較少，對 Linux 核心 Landlock ABI 新功能的跟進速度較慢**。目前它僅支援 **ABI v1–v3 與 v5**，缺少了幾個在現代沙箱中相當關鍵的能力：

- **缺乏 ABI v4（Linux 6.7）：** 無法限制 TCP `bind` 與 `connect` 埠號，等於無法阻擋子程序對外發起任意網路連線或掃描內網。
- **缺乏 ABI v6（Linux 6.12）：** 無法隔離跨沙箱的信號傳遞（scoped signals）與抽象 Unix Domain Socket（abstract UNIX sockets）。
- **缺乏 ABI v7（Linux 6.15）：** 無法啟用 Landlock 稽核日誌（audit logging）旗標來觀測被拒絕的操作。

因此，實務上 Python 團隊如果真的需要新版 ABI（例如同時鎖死檔案系統與 TCP 網路、或使用 Scope 隔離），通常有兩條路：**改用外部 `landrun` CLI**（最省事且支援至 ABI v11），或者**自己用約百行標準函式庫 `ctypes` 直接呼叫三個 Landlock 系統呼叫**（`SYS_landlock_create_ruleset`、`SYS_landlock_add_rule`、`SYS_landlock_restrict_self`），完全掌握結構體定義與 `ABI` 版本交涉邏輯。

---

### 3.3 `sandboxer`（Linux 核心範例 `samples/landlock/sandboxer.c`）：驗證神器，而非上線工具

[`samples/landlock/sandboxer.c`](https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/samples/landlock/sandboxer.c) 是 Landlock 作者 Mickaël Salaün 親自撰寫、隨附於 Linux 核心原始碼樹中的參考範例程式。它透過環境變數來接收沙箱規則（例如 `LL_FS_RO`、`LL_FS_RW`、`LL_TCP_BIND`、`LL_TCP_CONNECT`），編譯後即可快速測試規則效果：

```bash
LL_FS_RO="/usr:/lib:/lib64:/etc" \
LL_FS_RW="/work/job-x" \
LL_TCP_BIND="" \
LL_TCP_CONNECT="" \
./sandboxer /usr/bin/python3 /work/job-x/task.py
```

**實務定位非常明確：** `sandboxer` 極適合用來**測試驗證目標機器或容器宿主機的核心 ABI 支援度**（例如確認機房的節點是否已開啟 Landlock LSM、支援到第幾版 ABI、規則語意是否如預期生效），但它**不適合直接用於生產環境**：

1. 它本質上是教學與測試用範例，缺少完善的邊界錯誤處理與診斷輸出。
2. 沒有內建 `--env` 環境變數清理機制（甚至規則本身就是透過環境變數傳遞，若未清除還可能影響子程序行為）。
3. 沒有與 `seccomp`、`rlimit` 或 `cgroup` 的整合，也缺少像 `landrun --ldd` 這類工程便利設施。

---

### 3.4 `landlock`（Rust crate）：最權威完整的函式庫，但跨入 Python 有整合成本

[`landlock-lsm/rust-landlock`](https://github.com/landlock-lsm/rust-landlock)（發佈於 `crates.io/crates/landlock`，`0.4.8` 版）是由 **Landlock LSM 核心維護者親自維護**的官方 Rust crate。它支援 **ABI v1–v10**，並提供型別安全的規則建構器與嚴謹的相容性策略（`CompatLevel::BestEffort` 與 `CompatLevel::HardRequirement`）：

```rust
use landlock::{
    ABI, Access, AccessFs, CompatLevel, Compatible,
    PathBeneath, PathFd, Ruleset, RulesetAttr, RulesetCreatedAttr,
};

fn apply_sandbox(work_dir: &str) -> Result<(), Box<dyn std::error::Error>> {
    let abi = ABI::V10;
    Ruleset::default()
        .set_compatibility(CompatLevel::BestEffort)
        .handle_access(AccessFs::from_all(abi))?
        .create()?
        .add_rule(PathBeneath::new(PathFd::new("/usr")?, AccessFs::from_read(abi)))?
        .add_rule(PathBeneath::new(PathFd::new(work_dir)?, AccessFs::from_all(abi)))?
        .restrict_self()?;
    Ok(())
}
```

如果你的團隊原本就以 Rust 開發系統工具、Worker 或代理執行器，`rust-landlock` 無疑是目前**最成熟、最權威、ABI 跟進最完整**的首選。

但需要注意一個現實取捨：**如果你的主戰場是 Python**，導入 `rust-landlock` 就必須額外透過 **PyO3 + maturin** 包裝成原生擴充套件（native wheel，需為不同架構編譯 CI 產物），或是將其編譯成一支獨立的 Rust 輔助執行檔來啟動子程序——而一旦走到「獨立輔助執行檔」這一步，其部署形態就已經和直接放一支現成的 `landrun` 靜態執行檔高度重疊了。

---

### 3.5 `minijail` 與 `nsjail`：功能極強大，卻會撞上 AppArmor 的 `userns` 高牆

Google 開源的 [`Minijail`](https://google.github.io/minijail/) 與 [`nsjail`](https://github.com/google/nsjail) 是經歷過大規模生產驗證的老牌沙箱工具。它們的隔離維度遠超 Landlock 本身，能同時組合 Linux Namespaces（`CLONE_NEWUSER`、`CLONE_NEWNS`、`CLONE_NEWPID`、`CLONE_NEWNET`）、`seccomp-BPF` 系統呼叫過濾、`chroot`/`pivot_root` 與 `cgroups` 資源配額：

```bash
# 典型 nsjail 呼叫：建立獨立 user/mount/pid namespace 並掛載唯讀系統目錄
nsjail -Mo --user 99999 --group 99999 \
  -R /usr -R /lib -R /lib64 \
  -B /work/job-x \
  -- /usr/bin/officecli convert /work/job-x/input.docx
```

然而，在現代雲端與容器環境中，這類重度依賴 Linux 命名空間的工具正遇到一個非常棘手的阻礙：**AppArmor 對非特權使用者命名空間的封鎖**。

自 **Ubuntu 24.04+**（以及部分強化組態的 Debian／雲端發行版）起，主機預設啟用了 `kernel.apparmor_restrict_unprivileged_userns = 1`。當容器內的非特權程序嘗試呼叫 `clone(CLONE_NEWUSER)` 建立使用者命名空間以換取後續掛載或 PID 隔離權限時，核心會直接回傳 `EACCES`（`Permission denied`）並攔截執行——除非你擁有主機管理權限去修改 `sysctl`、撰寫額外的 AppArmor profile，或是賦予容器高風險的 `CAP_SYS_ADMIN` 權限。

**反觀純 Landlock 工具（`landrun`、PyPI `landlock`、`sandboxer`、`rust-landlock`）完全不需要建立使用者命名空間。** 它們只透過常規的 Landlock 系統呼叫在現有權限上下文內收斂存取範圍，因此可以**直接穿透 `apparmor_restrict_unprivileged_userns = 1` 的限制正常運作**，這也是 Landlock 在現代非特權容器內崛起的最核心原因。

---

## 4. Python 團隊容器內選型決策指南

對於以 Python 為主力開發語言、且工作負載運行在 Docker／Kubernetes 非特權容器中的團隊，建議直接依循以下決策路徑收斂選型：

<figure class="fig">
  <img src="/images/landlock-tooling-comparison/svg03-python-stack-decision-tree.svg" alt="Python 容器團隊沙箱工具選型決策樹：依據是否能加入靜態執行檔、是否需要 ABI v4 以上網路與 Scope 隔離、以及主機是否封鎖 CLONE_NEWUSER 給出明確建議" width="960" height="480" loading="lazy" />
  <figcaption>圖 3：Python 容器團隊的實戰選型決策樹——依映像檔限制、ABI 需求與主機命名空間政策快速鎖定方案。</figcaption>
</figure>

1. **需要隔離外部 CLI／子程序（如 `officecli`、`ffmpeg`、使用者腳本），且映像檔可放入 ~6 MB 靜態執行檔：**
   首選 **`landrun`**。零 Python 程式碼耦合、支援至 ABI v11、`--ldd` 與 `--env` 開箱即用，且不受 AppArmor `userns` 限制影響。
2. **嚴禁在映像檔加入任何外部執行檔，且只需要基礎檔案目錄讀寫限制（ABI v1–v3／v5 足夠）：**
   可採用 **PyPI `landlock`**，但務必在獨立子行程（`fork` + `restrict_self`）中套用，避免鎖死主行程。
3. **嚴禁加入外部執行檔，但必須使用 ABI v4 TCP 網路限制、v6 信號／抽象 Socket 隔離或 v7 稽核：**
   不要硬撐 PyPI `landlock`——改用 **約百行純 Python `ctypes` 直接呼叫三個 Landlock 系統呼叫**，或若團隊具備 Rust 能力，以 **PyO3 包裝 `landlock-lsm/rust-landlock`**（0.4.8，支援 ABI v1–v10）。
4. **剛拿到新主機或雲端容器節點，想先確認核心是否支援 Landlock 及實際生效的 ABI 版本：**
   編譯執行核心原始碼附帶的 **`samples/landlock/sandboxer.c`** 做快速煙霧測試，測完即退場，勿直接上線。
5. **需要完整的 PID 隔離、虛擬檔案系統視圖與 `seccomp-BPF` 系統呼叫白名單，且確定主機未封鎖非特權 `CLONE_NEWUSER`：**
   選擇 **`minijail` 或 `nsjail`**；若在 Ubuntu 24.04+ 等預設啟用 `apparmor_restrict_unprivileged_userns = 1` 的受限環境中遭遇 `EACCES`，則應回歸純 Landlock 路線（`landrun` 或 `rust-landlock`），避免為了跑沙箱反而放寬容器特權。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與專案連結</span> <a href="https://docs.kernel.org/userspace-api/landlock.html">Landlock: unprivileged access control — Linux Kernel Documentation</a> · <a href="https://github.com/Zouuup/landrun">Zouuup/landrun</a> · <a href="https://pypi.org/project/landlock/">landlock · PyPI</a> · <a href="https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/samples/landlock/sandboxer.c">samples/landlock/sandboxer.c</a> · <a href="https://github.com/landlock-lsm/rust-landlock">landlock-lsm/rust-landlock</a> · <a href="https://google.github.io/minijail/">Minijail</a> · <a href="https://github.com/google/nsjail">google/nsjail</a></p>
