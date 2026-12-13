---
title: "多 Agent 超輕量沙箱：在單一低記憶體 Linux 容器內隔離每位使用者的實戰選型指南"
description: "當伺服器只有 512 MB RAM、只能跑一個 Linux 容器，卻要同時執行多位使用者的 AI Agent，該怎麼避免彼此偷看或篡改檔案？一文看懂 Landlock LSM、多 UID 與 no-new-privileges 陷阱、bubblewrap/nsjail 與 cgroups v2 的輕量隔離選型。"
pubDate: 2026-12-07T17:27:08+01:00
category: "Systems"
tags: ["AI Agents", "Linux", "Sandboxing", "Landlock", "Containers", "Security"]
keywords: ["Container Sandbox", "Linux 安全", "Landlock LSM", "多 Agent 隔離", "cgroups v2", "seccomp-BPF", "PR_SET_NO_NEW_PRIVS", "Agentic AI", "平台工程師", "AI 基礎設施"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "單一低記憶體 Linux 容器內的多 Agent 超輕量沙箱選型與隔離架構圖解封面"
---

想像你在開發一個多租戶 AI Agent 平台：使用者的 Agent 必須能實際讀寫工作目錄裡的程式碼、跑測試腳本、執行終端機指令。最直覺的做法，是「每位使用者開一個獨立 Docker 容器或 MicroVM」。但現實往往很骨感——如果你的邊緣節點、免費層（Free Tier）雲端主機或高密度節點**總共只有 512 MB RAM**，而且平台限制你**只能啟動單一一個 Linux 容器**，你該怎麼辦？

把所有人的 Agent 塞進同一個容器裡跑在同一個使用者帳號下，等於讓所有租戶住進沒有隔間的大通鋪：只要其中一個 Agent 被 Prompt Injection 誘導執行 `cat /workspace/user_b/.env` 或 `rm -rf /workspace/*`，整台機器的資料就全軍覆沒。好消息是，Linux 核心本身就內建了幾種**幾乎不佔額外記憶體、也不需要巢狀虛擬化**的隔離武器。這篇文章會用最白話的比喻與技術細節，帶你一次比較 **Landlock LSM、多 UID 降權（避開 `no-new-privileges` 陷阱）、`bubblewrap` / `nsjail`**，以及它們和 `chroot`、Firecracker 等方案的取捨。

<p class="mfig-source-note"><strong>核心技術文件與開源工具：</strong> <a href="https://docs.kernel.org/userspace-api/landlock.html" target="_blank" rel="noopener noreferrer">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://docs.kernel.org/userspace-api/no_new_privs.html" target="_blank" rel="noopener noreferrer">No New Privileges Flag — The Linux Kernel documentation</a> · <a href="https://github.com/containers/bubblewrap" target="_blank" rel="noopener noreferrer">containers/bubblewrap</a> · <a href="https://github.com/google/nsjail" target="_blank" rel="noopener noreferrer">google/nsjail</a> · <a href="https://docs.docker.com/engine/security/seccomp/" target="_blank" rel="noopener noreferrer">Seccomp security profiles for Docker</a> · <a href="https://docs.kernel.org/admin-guide/cgroup-v2.html" target="_blank" rel="noopener noreferrer">Control Group v2 — The Linux Kernel documentation</a></p>

## 為什麼低記憶體單容器是多 Agent 沙箱的極限考驗？

如果記憶體充裕（例如 16 GB 以上），幫每個 Agent 配一間獨立的「套房」（Firecracker MicroVM 或獨立容器）是最省心的解法。但在 **512 MB RAM 的單一容器**裡，這個算盤完全打不響：

- **MicroVM 與使用者態核心太重：** 每個 Firecracker VM 光是啟動客體核心（Guest Kernel）與虛擬裝置就需要約 20～50+ MB 記憶體，Kata Containers 或 gVisor 也各有數十 MB 的額外開銷，更常需要 `/dev/kvm` 硬體虛擬化支援——在一般無特權容器裡根本拿不到。
- **Page Cache 無法共享：** 當 10 位使用者都在跑 Python、Node.js 或 Git 工具時，若各自包在獨立 VM 裡，相同二進位檔與函式庫的 Page Cache 往往無法直接共用；而在單一容器裡共享同一個 Linux 核心與根檔案系統，只需多花幾 KB 的行程控制區塊（`task_struct`）與檔案描述符就能同時跑起多個 Agent。

既然不能一人一間套房，我們就得在同一棟「公寓」（單一容器）裡，用 Linux 核心提供的鎖頭與門禁系統，確保每位使用者的 Agent **只能進出自己的房間、看不到別人的抽屜、也拆不掉整棟大樓**。

<figure class="mfig-frame"><img src="/images/multi-agent-low-ram-container-sandbox/svg01-low-ram-sandbox-spectrum.svg" alt="低記憶體單容器的隔離方案光譜比較：比較記憶體開銷、特權需求與檔案/行程隔離能力" width="960" height="480" loading="eager" /><figcaption>FIG 01 // 單主機隔離光譜：從幾乎零記憶體開銷的核心內建組合（多 UID + Landlock + seccomp + cgroups v2），到需要特權或數十 MB RAM 的巢狀容器與 MicroVM。</figcaption></figure>

---

## 方案一：Landlock LSM —— 不需 root 的核心級「隱形圍欄」

如果把傳統檔案系統權限比喻成「門鎖」，那 **Landlock LSM（Linux Security Module）** 就像是一副**戴上去就再也摘不下來的「隱形眼鏡 + 單向手銬」**。

從 Linux 5.13 開始正式納入主線核心的 Landlock，最大特色是**完全不需要 `root` 權限，也不需要 `CAP_SYS_ADMIN`**：任何一個普通行程，在啟動真正不可信的程式碼（或 AI Agent 工具）之前，都可以主動向核心「自我設限（Self-Sandboxing）」。一旦規則套用上去，就算這個行程自己或它 `fork`/`exec` 出來的任何子行程，**永遠無法撤銷或放寬這道圍欄**。

### 核心三步驟與 `PR_SET_NO_NEW_PRIVS`

在程式裡啟用 Landlock 只需三個系統呼叫：

1. **`landlock_create_ruleset()`**：建立一張規則表（Ruleset），宣告你想管控哪些操作（例如「讀檔」、「寫檔」、「執行」、「建目錄」）。核心採用**白名單（Allowlist）**思維——只要有宣告管控某類權限，沒被明確放行的路徑一律拒絕（`EACCES`）。
2. **`landlock_add_rule()`**：針對這張規則表加入具體放行規則，最常用的是 `LANDLOCK_RULE_PATH_BENEATH`（`path_beneath`），把某個目錄的檔案描述符（`fd`）綁定上去，允許該目錄樹底下的讀取或讀寫。
3. **`landlock_restrict_self()`**：把規則表正式鎖進目前執行緒的憑證（Credentials）裡，從此對這個行程與所有子孫行程生效。

不過在呼叫 `landlock_restrict_self()` 之前，有個絕對不能漏掉的前提：**必須先呼叫 `prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)`**（除非行程已經擁有 `CAP_SYS_ADMIN`）。為什麼？這是為了防止惡意程式「自己給自己套一個假沙箱，再去執行帶有 `setuid` 位元的系統程式藉機提權」。有了 `NO_NEW_PRIVS` 保證「之後永遠無法取得新特權」，核心才放心讓一般使用者自己掛上安全模組。

```c
/* 精簡示意：為單一租戶 Agent 套用 Landlock 目錄白名單 */
prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0);  // 必須先鎖上，否則一般行程無法套用

int ruleset_fd = landlock_create_ruleset(&attr, sizeof(attr), 0);
// 1. 唯讀掛載系統工具區（例如 /usr、/lib、/bin）
add_path_rule(ruleset_fd, "/usr", LANDLOCK_ACCESS_FS_READ_FILE | LANDLOCK_ACCESS_FS_READ_DIR);
// 2. 僅允許讀寫該使用者的專屬工作區（例如 /workspaces/user_a）
add_path_rule(ruleset_fd, "/workspaces/user_a",
              LANDLOCK_ACCESS_FS_READ_FILE | LANDLOCK_ACCESS_FS_WRITE_FILE |
              LANDLOCK_ACCESS_FS_READ_DIR  | LANDLOCK_ACCESS_FS_MAKE_REG);

landlock_restrict_self(ruleset_fd, 0);   // 圍欄正式生效，不可逆轉
close(ruleset_fd);
```

### ABI v1 到 v7 的能力演進（不只是管檔案）

很多人以為 Landlock 只能管檔案路徑，其實它的 ABI（目前已演進至 **v7**）早已把圍欄延伸到網路與行程間通訊：

- **ABI v1–v3（Linux 5.13–6.2）：** 奠定檔案系統存取控制基礎，支援檔案截斷（`TRUNCATE`）與跨目錄重新命名/刪除等精細權限。
- **ABI v4（Linux 6.7）：** 新增 **TCP 埠號限制**（`LANDLOCK_ACCESS_NET_BIND_TCP` 與 `CONNECT_TCP`），可以直接限制 Agent 只能連出特定埠號或禁止它自己開埠監聽。
- **ABI v6（Linux 6.12）：** 補上非常關鍵的**行程間防護**——限制**傳送信號（Signal Scope）**與**抽象 Unix Domain Socket（Abstract Unix Socket Scope）**，讓同在一個容器裡的 Agent A 無法隨便對 Agent B 送出 `SIGKILL`，也偷連不到同一層級其他沙箱的抽象 Socket。

### 幾乎 0 MB 額外記憶體，但「單獨使用」有三大盲區

Landlock 的規則直接掛在核心的物件參考（`struct landlock_ruleset`）上，對 RAM 的消耗幾乎是 **0 MB**，也沒有任何背景守護行程。但它**不是萬靈丹**，單獨只靠 Landlock 會有三個明顯盲區：

1. **看不到別人的檔案，但還看得到別人的行程（`/proc`）：** 如果容器沒有掛載 `hidepid=2` 的 `/proc`，Agent A 還是能透過 `ps` 或讀取 `/proc/<pid>/cmdline` 看到 Agent B 正在跑什麼指令、帶了什麼環境變數參數。
2. **不管資源上限：** Landlock 不限制記憶體用量也不限制 `fork()` 次數。一個失控的 Agent 只要跑出 `while true; do ... & done`（Fork Bomb）或吃光 512 MB RAM，一樣會拖垮整個容器。
3. **不擋非 TCP 系統呼叫：** 像是 UDP/ICMP、原始 Socket 或某些危險核心系統呼叫（如 `io_uring`、`ptrace`），仍需要搭配 **seccomp-BPF** 才能徹底封鎖。

---

## 方案二：多 UID（`CAP_SETUID` / `CAP_SETGID`）與 `no-new-privileges` 的致命陷阱

既然要把多位使用者的工作區隔開，另一個最經典、效能也幾乎是 0 成本的 Linux 機制就是 **DAC（自主存取控制，多 UID / GID）**：

- User A 的 Agent 跑在 `UID 10001`、工作目錄 `/workspaces/user_a` 設成 `0700`（只有 `10001` 能進能讀能寫）。
- User B 的 Agent 跑在 `UID 10002`、工作目錄 `/workspaces/user_b` 同樣設成 `0700`。

這樣一來，就算核心不支援最新版的 Landlock，Linux 最底層的檔案權限也會直接把跨租戶偷窺擋在門外。**然而，實務上有超過一半的團隊會在這裡踩進一個極危險的安全陷阱。**

### 陷阱：為了用 `su` / `sudo` 而拿掉 `no-new-privileges`

很多容器安全手冊（例如 Kubernetes `securityContext` 或 Docker `--security-opt`）都會強烈建議開啟 **`no-new-privileges: true`**。但如果你在容器裡想用 `su user_a -c "agent"` 或 `sudo -u user_a` 來切換身分，就會立刻發現跑不動——因為 `su` 與 `sudo` 本身是 **setuid-root 執行檔**，它們必須靠檔案上的 `SUID` 位元把權限拉高成 `root`，才能切換成目標 UID。

一旦你在容器設定裡開了 `no-new-privileges`，核心就會把所有 `SUID` 位元廢掉，`su`/`sudo` 直接失效。於是許多工程師為了圖方便，**被迫把容器的 `no-new-privileges` 關掉**。

這就像為了讓大樓保全能用萬能鑰匙開門，乾脆把整棟大樓的防盜門鎖拆掉：**只要被入侵的 Agent 在映像檔裡隨便翻到任何一個殘留的 `setuid` 二進位檔或帶有 File Capability 的執行檔，它就能在容器裡提權成 root，把整個多租戶防線一次擊穿。**

<figure class="mfig-frame"><img src="/images/multi-agent-low-ram-container-sandbox/svg02-uid-no-new-privs-trap.svg" alt="setuid 包裝程式導致被迫關閉 no-new-privileges 的風險，對比 Supervisor 行程內降權並重設保護位元的安全流程" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 避開 no-new-privileges 陷阱：左圖顯示依賴 su/sudo 會讓整個容器暴露在 SUID 提權風險中；右圖則是 Supervisor 在 fork() 後直接在行程內降權、鎖上 PR_SET_NO_NEW_PRIVS=1 再啟動 Agent。</figcaption></figure>

### 正解：Supervisor 行程內降權 ＋ 重設保護位元（In-Process Drop + Re-arm）

要同時享有「多 UID 隔離」與「`no-new-privileges` 鐵壁」，做法其實非常乾淨——**不要呼叫外部的 `su`/`sudo`，而是讓你的 Supervisor 主行程自己完成降權**：

1. **最小權限啟動 Supervisor：** 容器不需要完整 `root`，也不需要 `CAP_SYS_ADMIN`；只需賦予極窄的 `CAP_SETUID` 與 `CAP_SETGID`（若要替工作區改擁有者可加 `CAP_CHOWN`）。
2. **`fork()` 出子行程後，直接在行程內切換身分：**
   - 先設定補充群組與主群組：`setgroups(0, NULL)` → `setgid(tenant_gid)`
   - 再切換使用者：`setuid(tenant_uid)`（確保 Real / Effective / Saved UID 全部降成不可逆的 `tenant_uid`）
3. **立刻重新鎖上保護位元：** 呼叫 `prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)`。從這一毫秒起，這個子行程與它未來啟動的一切程式，永遠不可能再透過 `setuid` 檔案或任何方式拿回任何特權！
4. **套用 Landlock + seccomp-BPF：** 趁還沒 `execve()` 之前，把該租戶專屬的 Landlock 目錄白名單與 seccomp 系統呼叫過濾器掛上去。
5. **切換目錄並 `execve()`：** `chdir("/workspaces/user_a")` 後執行真正的 Agent 程序。

```c
/* Supervisor fork() 後的子行程初始化標準順序（In-Process Drop + Re-arm） */
if (setgroups(0, NULL) != 0 || setgid(tenant_gid) != 0 || setuid(tenant_uid) != 0) _exit(1);

// 1. 降權後立刻鎖死特權，彌補不呼叫 su/sudo 的同時保有最高防護
if (prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) != 0) _exit(1);

// 2. 掛上 Landlock 檔案/網路白名單與 seccomp-BPF
apply_landlock_for_tenant(tenant_workspace);
apply_seccomp_filter();

// 3. 進入 0700 專屬目錄並啟動 Agent
chdir(tenant_workspace);
execve(agent_argv[0], agent_argv, clean_envp);
```

這套流程不僅消除了整個容器映像檔裡的 `SUID` 提權風險，甚至連映像檔裡的 `/bin/su`、`sudo` 都可以直接移除，讓攻擊面縮到最小。

---

## 方案三：`bubblewrap`（`bwrap`）與 `nsjail` —— 輕量 Namespace 沙箱與容器巢狀的痛點

如果你希望每個 Agent 不只是「被關在特定目錄」，而是連**看到的根目錄 `/` 都是假的、執行 `ps` 也完全看不到其他人的行程**，那就會用到 Linux Namespaces（使用者命名空間 `CLONE_NEWUSER`、掛載命名空間 `CLONE_NEWNS`、行程命名空間 `CLONE_NEWPID`）。

在這類無守護行程（Daemonless）的輕量沙箱工具中，最著名的兩個代表是：

- **`bubblewrap`（`bwrap`）：** 最初為 Flatpak 設計，單一極簡 C 語言執行檔，啟動一個沙箱只需要約 **1～2 MB RAM**。它利用非特權 User Namespace（或 SUID 模式）替行程建立獨立的 Mount 與 PID Namespace，把系統目錄唯讀綁定進去、把租戶工作區可讀寫綁定進去，執行完畢即自動回收。
- **`nsjail`：** Google 開源的競技程式評測／沙箱工具，整合了 Namespaces、seccomp-BPF（支援 Kafel 語法）、cgroups 與資源限制（`rlimit`），記憶體開銷約 **2～5 MB RAM**，設定彈性極高。

### 為什麼在 Docker / Kubernetes 裡跑 `bwrap` 常噴 `Operation not permitted`？

理論上 `bwrap` 和 `nsjail` 既輕量又乾淨，但很多開發者興沖沖地把它們放進 Docker 或 Kubernetes 容器裡一跑，卻立刻遇到：

```text
bwrap: Creating new namespace failed: Operation not permitted
```

這不是你的參數寫錯，而是**宿主機的容器安全預設值故意擋住了「巢狀 Namespace」**，常見的三大攔路虎包括：

1. **Docker 預設 seccomp 設定檔：** 為了防止容器逃逸，Docker 預設會封鎖 `unshare` 與帶有 `CLONE_NEWUSER`、`CLONE_NEWNS` 等旗標的 `clone` 系統呼叫（除非容器本身被賦予 `CAP_SYS_ADMIN` 或客製化放寬 seccomp）。
2. **Ubuntu 24.04+ AppArmor 限制（`kernel.apparmor_restrict_unprivileged_userns=1`）：** 新版 Ubuntu 為了堵住 Kernel User Namespace 漏洞，預設禁止未經 AppArmor Profile 明確放行的非特權程式建立 User Namespace。
3. **被遮罩的 `/proc` 與掛載限制：** 容器執行時常會對 `/proc/acpi`、`/proc/kcore` 等路徑做 Read-only 或遮罩掛載；當 `bwrap` 試圖在巢狀環境裡重新掛載一個全新的 `/proc` 時，核心會為了防止繞過外層遮罩而直接拒絕。

因此，**`bwrap` / `nsjail` 非常適合跑在「你完全控制宿主機核心與 AppArmor/seccomp 設定」的環境**（例如直接跑在裸機 VM 裡的單一沙箱管理器）；但如果你是部署在無法調整宿主機安全策略的託管型容器平台（Managed Container / PaaS）裡，硬上 `bwrap` 往往會撞牆。

---

## 其他方案橫向比較：`chroot` / `mount --bind` vs. Firecracker / gVisor / Kata

在選型時，我們也常聽到團隊提出兩個極端方向的替代方案：一個是看似簡單的 `chroot`，另一個是近年很紅的 MicroVM 與使用者態核心。把它們放在同一張表裡比較，優劣立刻一目了然：

| 隔離方案 | 每 Agent 額外 RAM | 權限 / 核心需求 | 檔案系統與 `/proc` 隔離 | 主要優點 | 在單一低 RAM 容器的致命傷 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **多 UID + Landlock + seccomp + cgroups v2** | **~0 MB** | 僅需 `CAP_SETUID`/`GID`（Landlock 甚至不需特權）；Linux 5.13+ | `0700` 目錄 + 路徑白名單；需搭配 `hidepid=2` 遮蔽 `/proc` | 零額外記憶體、無巢狀衝突、相容多數 PaaS 容器 | 不支援 `bwrap` 式假根目錄視圖；需自行撰寫少量 Supervisor 啟動邏輯 |
| **`bubblewrap` (`bwrap`) / `nsjail`** | **~1–5 MB** | 需允許非特權 `CLONE_NEWUSER`（或 `CAP_SYS_ADMIN`） | 完整獨立 Mount & PID Namespace，原生隔離 `/proc` 與 `/` | 現成 CLI 工具、隔離體感接近獨立小容器 | 在 Docker/K8s 預設 seccomp 與 Ubuntu 24.04+ AppArmor 下常報 `EPERM` |
| **`chroot` + `mount --bind`** | **~0 MB** | 需 `CAP_SYS_ADMIN` 才能安全掛載與 `chroot` | 僅改變路徑根節點，無法隔離 PID、網路與 IPC | 指令簡單、幾乎零記憶體開銷 | **`chroot` 不是安全邊界**（有權限即可逃逸）；給容器 `CAP_SYS_ADMIN` 等於放棄容器隔離 |
| **gVisor / Kata / Firecracker** | **~20–120+ MB** | MicroVM 常需 `/dev/kvm`；高系統呼叫/虛擬化開銷 | 獨立客體核心或使用者態核心，隔離等級最高 | 強邊界防護，可擋多數 Linux 核心零日漏洞 | **記憶體與硬體需求完全不適合 512 MB 單容器**，無法共享 Page Cache |

特別提醒：**千萬不要把 `chroot` 當成多租戶安全沙箱。** Linux 官方文件早已明確指出 `chroot` 只是改變路徑解析起點的便利工具，並不是設計來防範惡意程式碼的安全邊界；更糟的是，為了動態執行 `mount --bind` 而給外層容器加上 `CAP_SYS_ADMIN`，會讓外層容器本身的隔離防線瞬間瓦解。

---

## 實戰選型藍圖：512 MB 單容器的黃金四層防線

回到一開始的場景：**一台只有 512 MB RAM、只能開一個容器的伺服器，要安全地同時跑起多位使用者的 AI Agent。**

綜合記憶體成本、相容性與安全深度，我們最推薦的預設架構是**「四層核心防線組合（Supervisor In-Process Drop）」**：

1. **第一層：cgroups v2 資源天花板（防鄰居吵鬧與 DoS）**
   - 為每位使用者的 Agent 建立獨立的 cgroup v2 子群組，強制設定 **`memory.max`**（例如 `128M`）與 **`pids.max`**（例如 `32`）。就算某個 Agent 寫出無窮遞迴或 Fork Bomb，只會被核心 OOM Killer 精準斬掉自己的子群組，完全不會連累其他使用者或 Supervisor。
2. **第二層：每租戶獨立 UID（`0700`）＋ 行程內降權（防跨租戶檔案存取）**
   - Supervisor 以 `CAP_SETUID`/`CAP_SETGID` 啟動，絕不在容器內使用 `su`/`sudo`。`fork()` 後直接呼叫 `setgroups`/`setgid`/`setuid` 切換成租戶專屬 UID，並立刻呼叫 **`prctl(PR_SET_NO_NEW_PRIVS, 1, ...)`** 鎖死特權，確保 `0700` 工作目錄牢不可破。
3. **第三層：Landlock LSM 白名單（精細化路徑與連線圍欄）**
   - 在 `execve()` 前套用 Landlock：唯讀放行 `/usr`、`/lib` 等執行期工具，僅對該租戶的 `/workspaces/<tenant>` 開放讀寫；若核心為 Linux 6.7+ / 6.12+，順便開啟 ABI v4 的 TCP 埠限制與 ABI v6 的 Signal/Abstract Socket 隔離。
4. **第四層：seccomp-BPF ＋ `/proc` `hidepid=2`（封鎖危險系統呼叫與行程窺探）**
   - 用 seccomp-BPF 封鎖 `ptrace`、`io_uring_setup`、`bpf`、`mount`、`clone(CLONE_NEWUSER)` 等高風險系統呼叫；如果容器掛載選項允許，在 `/proc` 加上 **`hidepid=2`**（或 `invisible`），讓每個 UID 完全看不到其他租戶的行程資訊。

<figure class="mfig-frame"><img src="/images/multi-agent-low-ram-container-sandbox/svg03-single-container-blueprint.svg" alt="512 MB 單一 Linux 容器的多 Agent 隔離藍圖：整合 Supervisor 降權、cgroups v2、每租戶 UID 0700、Landlock 與 seccomp-BPF" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // 實戰推薦藍圖：在單一 512 MB 容器內共享核心與 Page Cache，透過 Supervisor 行程內降權、cgroups v2 資源上限、Landlock 路徑白名單與 seccomp-BPF 同時隔離多位使用者的 AI Agent。</figcaption></figure>

### 什麼時候該升級到 `bwrap` / `nsjail`？

如果你控制的不是受限的 PaaS 容器，而是**可以自行調整宿主機 seccomp 與 AppArmor 策略的環境**（例如自建的裸機 VM 節點），那麼在保留 `cgroups v2` 與獨立 UID 的同時，把執行層升級成 **`bwrap` 或 `nsjail`** 會是極佳的進階選擇——只需要多付出約 1～5 MB RAM，就能換來每個 Agent 專屬的 `PID` 與 `Mount` Namespace，連 `/proc` 窺探問題也一併天然解決。

### 總結

在低記憶體的單一 Linux 容器裡做多 Agent 隔離，關鍵不在於「把重型虛擬機塞進小空間」，而是**善用 Linux 核心原本就具備的輕量原語**：用 **cgroups v2** 守住記憶體與行程數上限、用 **Supervisor 行程內降權 + `PR_SET_NO_NEW_PRIVS`** 避開 `su`/`sudo` 陷阱並落實 **`0700` 多 UID 隔離**、再疊加幾乎零記憶體成本的 **Landlock LSM** 與 **seccomp-BPF**。不用等硬體升級，512 MB RAM 同樣能跑出安全、乾淨、互不干擾的多租戶 AI Agent 沙箱。

<p class="mfig-source-note"><strong>參考文獻與延伸閱讀：</strong> <a href="https://docs.kernel.org/userspace-api/landlock.html" target="_blank" rel="noopener noreferrer">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://docs.kernel.org/userspace-api/no_new_privs.html" target="_blank" rel="noopener noreferrer">No New Privileges Flag — The Linux Kernel documentation</a> · <a href="https://github.com/containers/bubblewrap" target="_blank" rel="noopener noreferrer">containers/bubblewrap</a> · <a href="https://github.com/google/nsjail" target="_blank" rel="noopener noreferrer">google/nsjail</a> · <a href="https://docs.docker.com/engine/security/seccomp/" target="_blank" rel="noopener noreferrer">Seccomp security profiles for Docker</a> · <a href="https://docs.kernel.org/admin-guide/cgroup-v2.html" target="_blank" rel="noopener noreferrer">Control Group v2 — The Linux Kernel documentation</a></p>
