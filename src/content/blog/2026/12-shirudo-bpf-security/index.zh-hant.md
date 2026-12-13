---
title: "Shirudo 原始碼深度解析：OpenAI 與 Cisco 聯手打造的簽章 eBPF Linux 安全平台"
description: "從原始碼層級拆解 shirudo-dev/shirudo：釘選的 bpf-next 核心修補程式、ML-DSA-87 簽章的 .upatch 容器、TPM 2.0 NV 擴展遠端證明、OCI 拉取分發、ClickHouse OTLP 心跳驗證，以及 Lean 4 + CBMC 形式化驗證。"
pubDate: 2026-12-13T11:55:00+01:00
category: "Security"
tags: ["Shirudo", "eBPF", "Linux Security", "TPM 2.0", "Post-Quantum Cryptography", "Formal Verification", "OpenAI", "Cisco"]
keywords: ["shirudo-dev/shirudo", "OpenAI Cisco Shirudo", "eBPF LSM fmod_ret", "ML-DSA-87 CMS SignedData", "upatch_header SHRDUNAP", "TPM 2.0 NV_INDEX 0x01818E00", "nvpcr-init PCR 9", "shirudo-quote-check", "Beefile OCI bpm-index", "Lean 4 CBMC Coccinelle libFuzzer"]
featured: false
author: "Alex.Hsiao"
readTime: "閱讀時間約 16 分鐘"
cardImage: ./cover.webp
cardImageAlt: "Shirudo 原始碼深度解析專題封面，呈現 OpenAI 與 Cisco 打造的簽章 eBPF Linux 安全平台、TPM 2.0 遠端證明與後量子 ML-DSA-87 驗證架構"
---

# Shirudo 原始碼深度解析：OpenAI 與 Cisco 聯手打造的簽章 eBPF Linux 安全平台

由 **OpenAI** 與 **Cisco**（包含 Cisco 旗下 Isovalent eBPF 工程團隊）共同發布的開源專案 **Shirudo**（`shirudo-dev/shirudo`），是一套專為 Linux 執行時期設計的安全平台。即使攻擊者或惡意工作負載取得了主機的 **`root` 權限**，只要他們沒有掌握維運團隊離線保存的簽章私鑰（就像鎖在保險箱裡的「官方防偽鋼印」，只有它蓋出的補丁才能通過核心驗印，駭客拿不到就無法偽造），Shirudo 依然能強制執行核心層級的可觀測性、熱修補（Hotpatching）與強制存取控制。Shirudo 不依賴傳統容易被竄改的使用者空間守護進程（一般背景程式，例如 Python／FastAPI 伺服器）或未簽章的核心模組，而是將信任根錨定在支援 **eBPF**（Extended Berkeley Packet Filter——可想像成「Linux 核心（OS 最高權限裁判）內建的安全外掛引擎」，讓通過安全檢查的小程式不用重開機就能直接在核心裡監控或攔截系統動作）程式簽章的釘選 Linux 核心中：在開機早期鎖死 `bpf()` 系統呼叫、將執行時期策略封裝進後量子密碼學（**PQC**，Post-Quantum Cryptography）**ML-DSA-87** 簽章的 **`.upatch`** 容器（即 **Micropatch 微修補套件**——由維運端離線簽章封裝的輕量級安全補丁檔案，體積通常僅數十 KB，用來承載 eBPF 核心策略、CVE 熱修補或 Java Agent 規則，無須重開機即可動態載入與卸載）、把每次狀態轉換寫入 **TPM 2.0**（Trusted Platform Module 2.0，焊在主機板上的硬體公證晶片）量測暫存器，並透過無狀態密碼學證明與形式化驗證確保整個機群的完整性。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>

<figure class="mfig">
  <img src="/images/shirudo/how-it-works.avif" alt="Shirudo 端對端運作流程圖，展示從離線 ML-DSA-87 簽章建置、核心金鑰環驗證到 eBPF LSM 強制執行與 TPM 2.0 遠端證明" loading="lazy" />
  <figcaption>圖 1 — Shirudo 端對端運作流程：離線 ML-DSA-87 簽章、核心金鑰環驗證、eBPF LSM 強制執行與 TPM 2.0 量測遠端證明。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

> **讀前 30 秒白話導覽（先搞懂這三個核心概念再往下看）：**
> 1. **eBPF 與 LSM 是什麼？** 把 Linux 核心想成**機場飛航塔台**：**eBPF** 是一顆可熱插拔、出廠前經過嚴格 Verifier 安檢的微晶片（免重開機也不會弄垮系統），而 **LSM**（Linux Security Modules）則是核心敏感門檻前（`execve`、`open`、`connect`）的標準化安檢旋轉閘門，讓 eBPF 晶片當場決定*放行*或*攔截*。*（詳見第 5 節。）*
> 2. **`.upatch`「容器」是什麼？（不是 Docker！）** 它**不是**正在執行的 Docker 沙盒容器，而是一個**貼上防竄改封條的裝甲快遞包裹**——一份靜態單一二進位檔（≤ 16 MiB，類似 `.zip` 或 `.mp4` 檔案容器），把補丁酬載與 ML-DSA-87 密碼學封條打包在一起。*（詳見第 7 節。）*
> 3. **連 `root` 都不能載入未簽章 eBPF，那最初誰載入、為什麼病毒不能隨便載入？** 一般使用者本來就不能載入 eBPF（需 `CAP_BPF`），但在傳統 Linux 上一旦駭客或病毒拿到 `root` 就能自由載入惡意 eBPF。在 Shirudo 裡，由唯讀且經硬體驗證的開機映像（`UEFI Secure Boot` + `dm-verity`）在任何 App 與 `root` 登入啟動**之前**先跑 **`shirudo init`（PID 1）**：註冊公鑰環、掛上 `bpf2`／`seal` 守衛，並在**最後一步鎖死 `bpf_gates`**——此後就算病毒拿到 `root`，也無法再載入未簽章的 eBPF（回傳 `-EPERM`）。*（詳見第 6 節。）*

---

## 1. Shirudo 究竟能解決什麼問題？（4 大實戰場景與內建 `upatches`）

在深入探討 C 語言核心修補與二進位標頭之前，先用白話回答一個核心問題：**Shirudo 在真實生產環境中究竟用來做什麼？** 根據官方 `README.md`，Shirudo 主要鎖定四大實戰應用場景：

1. **執行時期安全與防竄改可觀測性（`kernel-obs`）**：即時追蹤主機上的行程執行、網路連線、DNS 回應與權限提升。即使攻擊者攻破服務並取得 **`root`** 權限，也無法卸載或遮蔽已簽章的 eBPF 感測器。
2. **免重開機線上熱修補（`kernel-cve`、`java-sql-inj`、`java-base64`、`java-pqc-tls`、`tls-pqc-kex`）**：透過 eBPF `fmod_ret`（作用類似 `@unittest.mock.patch`，在有漏洞的核心函式執行前直接攔截並回傳錯誤）在不重開機的情況下即時攔截存在漏洞的核心程式路徑，或以已簽章的 Java Agent upatch 保護執行中的 Java／JVM 服務（例如 SQL 注入防護、Base64 原生溢位防護與後量子 TLS）。
3. **容器、Kubernetes Pod 與 LLM Agent 沙盒隔離（`app-sandbox`）**：為容器、Kubernetes Pod 與自主 AI／LLM Agent 強制套用核心層級的沙盒與最小權限邊界——嚴格限制可執行的程式、可連線的網路與可寫入的檔案。
4. **嵌入式／邊緣裝置機群分發與合規證明**：透過 OCI 登錄庫將極小型的已簽章 `.upatch` 套件推送至作業系統更新週期緩慢的邊緣裝置，並利用 **TPM 2.0** 遠端證明驗證每一台機器確實處於受保護狀態。

### 內建 `upatches/` 套件總覽：各自解決什麼問題

專案的 `upatches/` 目錄內建了 8 個可直接建置的套件（另含 `test/` 測試範例），下表整理每個套件在真實場景中的功能：

| 套件名稱（`upatches/`） | 邊界層級 | 解決的實戰問題 |
| :--- | :--- | :--- |
| **`kernel-obs`** | 核心層（僅觀測） | 追蹤已執行程式、網路對端與流量、監聽埠、DNS 回應、權限轉換、憑證／持久化檔案存取，以及 `unshare()` 使用者命名空間呼叫次數（`userns-unshare-counter`，追蹤隔離的 UID 沙盒——宛如 Linux 權限的 `venv`）。 |
| **`kernel-cve`** | 核心層（`fmod_ret`／偵測） | 免重開機即可部署的核心漏洞偵測與攔截（如 `CVE-2025-71093` e1000 TBI、`CVE-2026-31675` netem、`CVE-2026-63984` RPL 與 `CVE-2026-31431` `AF_ALG`／`alg_splice` 阻斷——其中 `AF_ALG` 是 Linux 核心的 Socket 加密介面）。 |
| **`app-sandbox`** | 核心層（eBPF LSM） | 限制應用程式可執行的二進位檔、對外連線網路與可寫入／更名／截斷的檔案路徑（內附 Apache httpd 與 PHP-FPM 沙盒，可緩解 PHP2Shell `CVE-2026-109618`／`CVE-2026-109619` 入侵後橫向擴散）。 |
| **`tls-pqc-kex`** | 核心層（OpenSSL 探針） | 將 **`uprobe`**（使用者空間函式掛勾）掛在 OpenSSL C 引擎（`libssl.so.3`，即 Python `ssl` 模組底層的共用函式庫）上，強制 nginx 與 Apache httpd 僅接受具備 **ML-KEM**（後量子金鑰交換）的 TLS 1.3（`X25519MLKEM768`、`SecP256r1MLKEM768`、`SecP384r1MLKEM1024` 或 `MLKEM512/768/1024`），阻斷純傳統演算法交握。 |
| **`java-sql-inj`** | JVM 使用者空間（`-javaagent`） | 以 **Byte Buddy**（執行時期位元組碼改寫，類似 Python 的猴子補丁或 AST 匯入掛勾）實作的 Java Agent，插樁所有 **JDBC `Statement`** 呼叫（`execute`、`executeQuery`、`executeUpdate`——相當於 Python DB-API 的 `cursor.execute(sql)`），在 SQL 送達資料庫前攔截結構性 SQL 注入（如註解前引號或 `OR 1=1` 恆真式）並拋出 `SecurityException`。 |
| **`java-pqc-tls`** | JVM 使用者空間（`-javaagent`） | 註冊 BouncyCastle 的 **`BCJSSE`** 提供者（類似把 Python 內建 `ssl` 模組換成 `cryptography`／OpenSSL），讓內建 JSSE 尚未支援後量子群組的 **JVM**（Java 虛擬機，相當於 CPython 直譯器）也能協商混合式 `X25519MLKEM768` TLS 金鑰交換。 |
| **`java-base64`** | JVM 使用者空間（`-javaagent`） | 基於 **JDK Class-File API** 的 Java Agent，保護 `java.util.Base64$Decoder.decode0` 免受 **x64 AVX-512 尾端下溢漏洞**（`CVE-2026-114938`）影響——防止 CPU 向量指令像 C 擴充套件寫爆 `bytearray` 一樣越界寫入目的陣列。 |
| **`java-watch`** | 核心／行程（僅觀測） | 列出主機上執行中的 JVM（映射 `libjvm.so` 的行程——JVM 的核心 C 引擎，如同 `libpython.so`）與各 JVM 開啟的 `/run/shirudo-java/*.jar` 密封代理程式，藉此揪出未被保護的 JVM（如早於套件啟動、位於容器內或未套用 `JAVA_TOOL_OPTIONS` 者）。 |

### 為什麼內建 `upatches/` 有一半都是 Java？對 Java 特別好嗎？

並不是 Shirudo 偏心 Java，而是因為**兩個現實原因剛好碰在一起**：

1. **核心層的 eBPF 看不懂 JVM 虛擬機裡面的業務邏輯**：像 SQL 注入、Base64 解析溢位或 TLS 加密套件設定，都發生在 **Java 程式內部的方法呼叫**。在作業系統核心眼裡，那只是一支 `java` 行程在傳送一般網路封包，eBPF 沒辦法在核心層拆解 Java 類別與參數驗證。
2. **Java 天生有「免改碼、免重編」的標準外掛機制（`-javaagent`）**：跟 Python、Go 或 C++ 不同，Java 允許維運人員透過 `JAVA_TOOL_OPTIONS` 在 JVM 啟動時自動掛載 `.jar` 外掛（概念上類似設定 `PYTHONPATH` 搭配 `sitecustomize.py` 在 `main()` 之前自動載入掛勾），不用等開發團隊花幾週重編舊系統。

白話來說：**Linux 核心層的 eBPF + TPM 才是所有語言（Python、Go、C++、容器、AI Agent）共同的主防線**；而 **Java upatch** 則是替企業大量「祖傳 Java 微服務」多補的一層應用防護盾。唯一要注意的是：Java upatch 只在 **JVM 啟動時**載入，已經在跑的舊 JVM 要重啟一次才會吃進新外掛。

---

## 2. Shirudo 如何讓 AI Agent 與日常應用更安全：具體實戰案例與示範

光知道 Shirudo 會為 eBPF 程式簽章還不夠——更重要的是看懂**當系統真正遭到攻擊或失控時，它究竟攔下了什麼**。以下透過三個具體的日常與生產環境案例，展示 Shirudo 如何在 Linux 核心層保護 AI Agent、Web 伺服器與線上機群。

<figure class="mfig">
  <img src="/images/shirudo/agent-sandbox-enforcement.zh-hant.avif" alt="圖解 Shirudo app-sandbox 如何在 Linux 核心 LSM 邊界攔截遭 Prompt Injection 劫持的 AI Agent，阻止啟動 bash、透過 curl 外洩 .env 或寫入持久化腳本" loading="lazy" />
  <figcaption>圖 2 — Shirudo 的 <code>app-sandbox</code> 如何圍堵遭 Prompt Injection 劫持的 AI Agent：子行程自動繼承沙盒策略位元，核心 eBPF LSM 掛勾即時阻斷未授權的 <code>execve()</code>、對外 <code>connect()</code> 與檔案寫入——即使行程取得 <code>root</code> 權限亦無法解除。來源：改編自 <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a> 的 <code>upatches/app-sandbox/</code>。</figcaption>
</figure>

### 具體案例 1 — 保護 AI Agent／MCP 工具執行器免受 Prompt Injection 攻擊

假設你在開發機或 CI 伺服器上執行一個自主寫程式的 AI Agent，或一個 **MCP**（Model Context Protocol，模型上下文協定——用來連接 AI 助理與本地工具、資料來源的標準協定）工具執行器，並請它幫忙摘要一個第三方 GitHub 儲存庫。該儲存庫的 `README.md`（或它抓取的網頁）中卻暗藏了 **Prompt Injection**（提示詞注入——隱藏在不可信外部文字中的惡意指令，專門劫持模型接下來的工具呼叫）：誘騙 Agent 啟動 `bash`、讀取你的 `.env` 機密並用 `curl` 外傳，或寫入後門腳本。

若只依賴應用層的提示詞護欄（「請不要執行 `curl`」），一旦 Agent 擁有 Shell 或子行程呼叫能力，被注入的指令就會以 Agent 的完整作業系統權限執行。透過 Shirudo 的 **`app-sandbox`**，圍堵直接發生在 Linux 核心層：

1. **一次標記、全體子行程繼承**：`Beefile` 中的 `[[upatches.policy]]` 會將**策略位元**（類似 `enum.IntFlag` 的位元旗標，例如 `0x4`）標記在 Agent 執行檔的 `security.bpf.shirudo.policy` **擴展屬性**（`xattr`——附加在檔案上的額外鍵值對中繼資料，就像 `file.__dict__`）上。Agent 一啟動即進入沙盒，且**它所衍生的每一個子行程或輔助腳本都會自動繼承相同的沙盒策略位元**。
2. **透過 `sandbox.toml` 強制執行三道邊界**：
   - **`exec`**：嚴格限制 Agent 可執行的二進位檔白名單（例如僅允許自身執行檔或指定的 `mcp-tools` 策略）。未經標記的 `/bin/bash` 或 `/usr/bin/curl` 根本無法啟動。
   - **`network`**：以 **CIDR**（Classless Inter-Domain Routing，無類別域間路由——例如 `10.0.0.0/8` 的 IP 網段表示法）白名單限制對外連線僅能前往 `@localnet` 或指定的內部 LLM API 代理伺服器 IP，並全面封鎖 **Raw Socket 與 Packet Socket**（繞過一般 TCP/UDP 的低階封包介面，如同手動組裝原始封包而非使用 `urllib` 或 `socket.SOCK_STREAM`）。
   - **`deny.create`／`deny.rename`／`deny.write`**：透過檔名樣式禁止建立、更名或覆寫敏感檔案與持久化腳本（例如 `*.sh`、`*.py` 或 `.bashrc`）。
3. **就算提權成 `root` 也無法逃逸**：即使被注入的惡意負載利用本地漏洞將權限提升至 **`root`**，只要嘗試卸載 eBPF 沙盒或竄改 `/run/shirudo/bpffs`，Shirudo 密封的 `.bpf` 金鑰環與 **`bpf_gates`** 就會直接回傳 **`-EPERM`**（*Operation not permitted*，Linux 核心代表「操作不允許」的錯誤碼）。

以下為改編自 `upatches/app-sandbox/Beefile` 與 `upatches/app-sandbox/sandbox.toml` 的**示意性設定範例**，展示如何為 AI Agent 執行器建立沙盒：

```toml
# 示意性 Beefile 片段（改編自 upatches/app-sandbox/Beefile）
[[upatches.policy]]
id = "ai-agent"
bit = 0x4
paths = ["/usr/local/bin/agent-runner"]

# 示意性 sandbox.toml 片段（改編自 upatches/app-sandbox/sandbox.toml）
[networks]
llm_proxy = ["10.24.0.10/32"]

[sandbox.ai-agent]
exec = []                         # 僅允許執行帶有 ai-agent 自身標籤的執行檔
network = ["@llm_proxy"]          # 僅允許連線至內部 LLM／MCP 代理 CIDR 網段

[sandbox.ai-agent.deny]
create = ["*.sh", "*.py", ".env*"]
rename = ["*.sh", "*.py", ".env*"]
write  = ["*.sh", "*.py", ".env*", "*.bashrc"]
```

當遭 Prompt Injection 劫持的 Agent 試圖執行三步攻擊時，核心 eBPF LSM 掛勾（`app-sandbox.bpf.c`）會在 **系統呼叫（`syscall`）邊界**（Python 呼叫跨越至核心的邊境）立即以 `-EACCES`（*Permission denied*——在 Python 中會拋出 `PermissionError`）攔截每一次呼叫，而 `bpf_gates` 則會以 `-EPERM`（*Operation not permitted*）阻擋任何 `root` 卸載企圖：

- `execve("/bin/bash", ...)`（`subprocess.run()` 底層呼叫的系統呼叫）或 `execve("/usr/bin/curl", ...)` → **直接阻斷**（未標記的二進位檔不在 `exec` 白名單內）。
- `connect()` 至 `198.51.100.42:443`（`socket.connect()` 底層呼叫）→ **直接阻斷**（超出 `@llm_proxy` CIDR 範圍）。
- `open(".bashrc", O_WRONLY)`（`open(".bashrc", "w")` 底層呼叫）或 `create("backdoor.sh")` → **直接阻斷**（命中 `deny.write`／`deny.create`），任何 `bpf()` 卸載嘗試則回傳 **`-EPERM`**。

### 具體案例 2 — 真實的 `upatches/app-sandbox/demo/`：防堵 Web 應用 PHP2Shell（`CVE-2026-109618`／`CVE-2026-109619`）

在專案的 `upatches/app-sandbox/` 目錄中，Shirudo 內建了一個可直接執行的真實示範（`demo/`），針對 Apache httpd 與 PHP-FPM 緩解 PHP2Shell 漏洞公告 **`CVE-2026-109618`** 與 **`CVE-2026-109619`**。以下是 `/upatches/app-sandbox/sandbox.toml` 的真實規則：

```toml
[networks]
localnet = [
	"127.0.0.0/8",
	"10.0.0.0/8",
	"172.16.0.0/12",
	"192.168.0.0/16",
	"169.254.0.0/16",
	"::1/128",
	"fc00::/7",
	"fe80::/10",
]

[sandbox.apache]
exec = []
network = ["@localnet"]

[sandbox.apache.deny]
create = ["*.php"]
rename = ["*.php"]
write = ["*.php"]

[sandbox.php-fpm]
exec = []
network = ["@localnet"]

[sandbox.php-fpm.deny]
create = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
rename = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
write = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
```

用白話來說：就算 PHP 本身存在 **RCE**（Remote Code Execution，遠端程式碼執行——讓攻擊者能透過網路在目標主機執行任意程式碼的漏洞），攻擊者的程式碼仍被牢牢困在沙盒內：
- **無法植入 `.php` Webshell**（攻擊者留在網頁伺服器上用來長期遠端操控的惡意腳本），因為 `deny.create`、`deny.rename` 與 `deny.write` 封鎖了所有 `*.php`／`*.phar`／`*.phtml` 異動。
- **無法啟動 `/bin/sh`** 或呼叫系統工具進行橫向移動，因為 `exec = []` 禁止執行已標記 Web 伺服器以外的任何程式。
- **無法回連攻擊者的 C2**（Command and Control，命令與控制伺服器——攻擊者用來下達指令或接收竊取資料的遠端主機），因為 `network = ["@localnet"]` 將對外連線鎖死在私有／本地迴環網段。

這為維運團隊爭取了寶貴的緩衝時間，從容安排 PHP 版本升級而不必擔心入侵後立即全面失守。

### 具體案例 3 — 日常開發與維運實戰體驗

- **週五深夜免重開機 CVE 護盾（`kernel-cve`）**：週五晚上爆出影響 1,000 台生產主機的 Linux 核心重大漏洞。安全團隊不必清空流量並逐台重開機，只需簽章一個極小的 `kernel-cve` `.upatch`（利用 `fmod_ret` 攔截漏洞路徑）並推送至 **OCI** 登錄庫；各節點自動拉取套用後，再透過 `shirudo attest` 以 **TPM 2.0** 向合規儀表板證明 1,000 台主機已全數受到保護——全程零停機。
- **運行中 Java 服務即時防護（`java-sql-inj`）**：接手一個疑似存在 SQL 注入漏洞的舊版 JVM 微服務，重新編譯與測試原始碼需要數週。只要載入 Shirudo 已簽章的 `java-sql-inj` upatch，Byte Buddy `-javaagent` 會在執行時期自動插樁 JDBC `Statement` 呼叫，並在結構性 SQL 注入（如 `OR 1=1` 或引號接註解）送進資料庫前直接拋出 `SecurityException`。
- **5 分鐘瀏覽器免安裝體驗（無需本機 Linux／KVM 環境）**：想立即動手體驗 `shirudo status`、`.upatch` 載入與核心級 `root` 隔離，卻沒有本機 Linux KVM 環境？直接在瀏覽器開啟 Isovalent 提供的免費互動式實驗室：**[Shirudo Getting Started Lab](https://labs.isovalent.com/#/lab/shirudo-getting-started)**。

---

## 3. 為何光靠 Docker、Landlock、seccomp 與 VM 還不夠？（各工具適用邊界）

工程師常會問：「*我們已經有 Landlock、`seccomp`、Docker 容器與 microVM 了，為什麼還需要 Shirudo？*」簡短的答案是：**每層工具守護的信任邊界不同**，一旦攻擊者在主機或客體作業系統內取得 `root` 權限，傳統隔離工具就無法阻止他——也無法免重開機熱修補核心漏洞，或透過硬體 TPM 向遠端證明機群的即時防護狀態。

| 能力／維度 | **Landlock** | **Docker**（`namespaces` / `cgroups` / `seccomp` / AppArmor） | **VM / microVM**（Hypervisor 虛擬機監控器） | **Shirudo**（簽章 eBPF + TPM 2.0） |
| :--- | :--- | :--- | :--- | :--- |
| **強制執行層級** | 由程式自身主動啟用的核心 **LSM**（`landlock_restrict_self()`） | 共用的宿主 Linux 核心（資源隔離與系統呼叫過濾） | 各獨立客體核心*之間*的硬體／Hypervisor 隔離 | 宿主或客體 Linux 核心（`bpf-next` LSM、`fmod_ret`、uprobe）+ TPM 2.0 |
| **能否防禦被攻陷的 `root`？** | **否。** 僅限制呼叫程序與其子程序；沙盒外的 `root` 程序完全不受限 | **否。** 容器共用宿主核心；容器逃逸或被攻陷的宿主 `root` 可繞過容器邊界 | **VM 之間：可以。VM 內部被攻陷：否**（客體 `root` 仍掌控客體核心） | **可以**（在其威脅模型內：沒有離線簽章金鑰的 `root` 無法卸載或致盲策略） |
| **零重開機核心／JVM 熱修補** | **否**（僅支援檔案系統／網路沙盒） | **否**（須重建映像檔或重啟容器／核心） | **否**（須重啟客體核心或替換整台 VM） | **是**（`fmod_ret` 核心 CVE 護盾 + 已簽章 JVM Byte Buddy 代理） |
| **硬體 TPM 機群遠端證明** | **否** | **否** | **僅限宿主層**（即使啟用 vTPM，仍無已簽章的 eBPF 狀態日誌） | **是**（`NV_INDEX` 延伸寫入 + ClickHouse 無狀態驗證 `TPM2_Quote`） |

用白話拆解各工具的邊界，就能看清 Shirudo 補上的拼圖：

- **Landlock**（Linux 非特權沙盒機制）屬於**自我限制（Self-imposed）**：程式必須主動呼叫 `landlock_restrict_self()` 來鎖住自己與子程序。它無法從外部強制約束未修改的第三方二進位檔，擋不住已經淪陷的 `root` 帳號，也無法向遠端儀表板提供密碼學證明。
- **Docker**（結合 Linux **namespaces** 視野隔離、**cgroups** 資源配額、**seccomp**〔Secure Computing Mode，系統呼叫過濾〕與 **AppArmor** 強制存取控制）是在**共用的宿主核心**上隔離工作負載。正如 Shirudo 的 `Documentation/security/threat-model.rst` 所指出，一旦管理員帳號淪陷或出現共用核心的容器逃逸漏洞，容器邊界隨即失效；而且 Docker 也無法在週五深夜不停機熱修補核心 CVE 或為運行中的 JVM 加上防護。
- **VM 與 microVM** 透過 **Hypervisor** 隔離*不同虛擬機之間*，卻無法保護*單一已被攻陷的 VM 內部*。一旦攻擊者在雲端 VM 內取得 `root`，Hypervisor 並不會阻止他篡改 VM 內的安全代理。Shirudo 官方文件也指出，Shirudo 可直接部署於搭載 **vTPM**（Virtual TPM，虛擬 TPM）與 **UEFI Secure Boot** 的雲端 VM 或 microVM *內部*，從客體核心內部建立防線。

**實務選型建議（誠實的工程準則）：** 如果你執行的是單機或本地容器環境、充分信任宿主 `root` 且能接受停機重開機，那麼 **Docker + Landlock + `seccomp`** 更簡單且完全夠用。**Shirudo** 則是為生產環境、多租戶、AI Agent 與邊緣／嵌入式機群打造——在這些場景中，就連 `root` 也可能淪陷、重啟代價極高，且合規稽核要求具備硬體 TPM 的密碼學證明。

### 生活化比喻：裸機、容器與 Kubernetes 叢集

- **裸機（Bare Metal）**：就像直接焊死在鋼筋水泥地基裡的防盜鎖與監視器。即使小偷偷走了大樓總管家的萬能鑰匙（`root`），也無法從內部拆掉鎖頭（`bpf2`／`seal` LSM 閘門與已封裝鎖定的 `.bpf` 金鑰環）或關掉監視器（`kernel-obs`）。
- **容器 / Docker（Containers）**：就像在同一棟大樓裡共用同一套水電管線與地基（共用的宿主 Linux 核心）的出租套房。房門鎖（`Namespaces` + `seccomp` + `Landlock`）能防住一般房客，但若有人鑿穿隔間牆（容器逃逸）或搞定了房東（`root`），Shirudo 會直接在核心的主水電總閥處強制執行規則。
- **Kubernetes / K8s 叢集**：就像管理數百棟公寓大樓（Node 節點）的物業總部。透過 OCI `upatch` 樹狀選擇器（`[upatches.tree.selector.labels]`，例如 `role = ["web"]`），每棟大樓會自動拉取對應住戶所需的防護規則，並每天回傳經過硬體簽章的點名報到（TPM 2.0 `shirudo attest` + OTLP `keepalive` 送進 ClickHouse），證明沒有任何門鎖遭到破壞。

---

## 4. Shirudo 如何賦能 AI 驅動的入侵偵測與閉環防禦（及更多實戰場景）

<figure class="mfig">
  <img src="/images/shirudo/ai-intrusion-closed-loop.zh-hant.avif" alt="圖解 Shirudo 驅動的 AI 入侵偵測與閉環防禦管線：從 kernel-obs eBPF 遙測與經 TPM 簽章的 OTLP 心跳送入 ClickHouse，到 AI 草擬 .upatch 緩解補丁並由離線 ML-DSA-87 金鑰簽章閘道放行" loading="lazy" />
  <figcaption>圖 3 — Shirudo 的 AI 驅動入侵偵測與閉環防禦架構：<code>kernel-obs</code> eBPF 感測器將抗篡改、具 TPM 證明的 OTLP 遙測送入 ClickHouse；AI 事件回應 Agent 關聯攻擊鏈並草擬更嚴格的 <code>.upatch</code> 或 <code>sandbox.toml</code> 策略，最後由離線人類／HSM 簽章閘道保有專屬 ML-DSA-87 簽章權並透過 OCI 推送。來源：改編自 <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

除了即時阻斷攻擊，Shirudo 也解決了 **AI 安全與異常偵測管線** 的根本難題：*「垃圾進、垃圾出」的不可信遙測資料*。在一般 Linux 主機上，攻擊者取得 `root` 後便能殺掉 EDR 代理、偽造日誌或致盲感測器。Shirudo 則將**抗篡改、具 TPM 證明的 OTLP 遙測資料**直接送入 ClickHouse，為 AI 模型提供高訊噪比且可信的行為數據。

### 供給 AI 異常偵測的抗篡改遙測

- **結構化區間行為增量（`upatches/kernel-obs`）**：`kernel-obs` 套件（包含 `obs_exec.bpf.c`、`obs_net.bpf.c`、`obs_dns.bpf.c`、`obs_priv.bpf.c`、`obs_file.bpf.c` 與 `userns-unshare-counter.bpf.c`）會匯出精簡的每個匯出區間增量——涵蓋執行過的二進位檔、網路對端與流量、DNS 回應、提權轉換、敏感檔案開啟以及 `unshare()` 使用者命名空間呼叫。每筆快照皆附帶 `interval.overflow` 與 `interval.lost` 計數器及 **TPM 簽署的 `keepalive` 心跳**，讓 AI 偵測模型能明確區分「主機很安靜」與「遙測被丟棄或遭篡改」。
- **高信心度的篡改與完整性訊號**：Shirudo 會追蹤專門用於規避偵測與竊取記憶體的操作——例如 `ptrace`（行程除錯／注入，就像把 `pdb` 附加到另一個執行中行程）、`/proc/<pid>/mem` 與 `process_vm_readv`（直接讀取其他行程的記憶體）、`DevMem`（`/dev/mem` 實體記憶體存取）以及 `KexecSignature`（試圖透過 `kexec` 在不完整重開機的情況下熱替換執行中的核心）。對 AI 入侵偵測系統而言，這些篡改計數器一旦飆升，幾乎是零誤報的入侵後活動指標。
- **結合離線金鑰隔離的 AI 閉環回應**：正如 Shirudo 的 `README.md` 所強調，`.upatch` 程式是小巧、邏輯獨立的單元，**無論工程師或 AI Agent 都能閱讀、生成與維護**。這催生出一套安全的閉環防禦工作流：
  1. AI 事件回應 Agent 查詢 ClickHouse OTLP 資料表，關聯出多階段入侵鏈。
  2. AI 自動草擬更嚴格的 `sandbox.toml` 策略或針對性的 `fmod_ret` `.upatch` 緩解補丁。
  3. **人工／離線簽章閘道**：由於 AI Agent 本身**不持有**離線 **ML-DSA-87** 簽章金鑰，它會將候選補丁交給人類維運人員或離線簽章 **HSM**（Hardware Security Module，硬體安全模組——宛如鎖在保險庫裡的伺服器級 YubiKey）簽署後再透過 OCI 推送——在不賦予 AI 原始核心簽章權限的前提下，快速完成防禦閉環。

### 來自 `upatches/` 的更多真實應用場景

- **憑證與持久化檔案監看（`kernel-obs/file-watch.list`）**：自動記錄任何開啟 SSH 金鑰（`id_rsa`、`id_ed25519`、`authorized_keys`）、雲端／Git／容器機密（`.kube/config`、`.docker/config.json`、`.git-credentials`、`shadow`）或寫入持久化路徑（`ld.so.preload`——C 語言動態連結器版的 `sitecustomize.py`，會在每個程式啟動前預先載入指定函式庫——加上 `crontab`、`cron.d/*`、`modules-load.d/*`）的執行檔、cgroup 與憑證身分——在不阻斷正常維運工具的前提下，及早揪出憑證竊取與持久化植入。
- **容器逃逸早期預警（`userns-unshare-counter`）**：透過單調遞增的 OTLP 計數器 `kernel_obs.userns_unshare_calls` 統計每一次請求建立新**使用者命名空間（`userns`）**（隔離的 UID 沙盒，宛如 Linux 權限的 `venv`）的 `unshare()` 呼叫。非特權使用者命名空間的異常激增，正是 Linux 核心提權與容器逃逸漏洞利用的典型前兆。
- **後量子密碼學平滑過渡（`tls-pqc-kex` 與 `java-pqc-tls`）**：無需重寫舊版應用程式，即可防範「*先竊取留存、待量子電腦問世後再解密*」的威脅。`tls-pqc-kex` 透過 eBPF `uprobe` 在 `nginx` 與 Apache `httpd` 上強制執行 **ML-KEM**（FIPS 203，如 `X25519MLKEM768`——用於 TLS 交握的後量子金鑰交換，不同於 ML-DSA-87 簽章）；`java-pqc-tls` 則為運行中的 JVM 掛載 BouncyCastle `BCJSSE` 提供者，讓舊版 JDK 自動協商混合後量子 TLS 1.3。

---

## 5. 白話名詞速查：掌握核心技術縮寫與 Python 心智模型

Shirudo 的程式碼橫跨 Linux 核心內部機制、Java／JVM 插樁、後量子密碼學、硬體信任根與形式化驗證。如果你平常主要撰寫 Python，下面的圖解與速查表會先將每個專業術語對應到熟悉的 Python 或生活化心智模型，再帶你閱讀 C 語言原始碼：

<figure class="mfig">
  <img src="/images/shirudo/userspace-kernel-border.zh-hant.avif" alt="專為 Python 開發者設計的心智模型圖，顯示使用者空間（Python、root、JVM -javaagent）與 Linux 核心（LSM、bpf_gates、bpffs）及硬體 TPM 2.0 之間的 syscall 邊界" loading="lazy" />
  <figcaption>圖 4 — Python 開發者心智模型地圖：Python 應用、<code>root</code> 與 JVM <code>-javaagent</code> 位於使用者空間，<code>syscall</code> 邊界發生了什麼事，以及為何核心 eBPF LSM 閘門、<code>bpffs</code> 與硬體 TPM 2.0 位於 <code>root</code> 之下。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### 生活化比喻：到底什麼是 eBPF 與 LSM？

如果你平常沒有接觸過作業系統底層，**eBPF** 與 **LSM** 聽起來很容易像硬核黑話。用一個日常機場安檢的比喻，就能秒懂兩者的分工：

- **為什麼 Linux 核心需要安全的「外掛機制」**：把 Linux 核心想像成**整座機場的中央飛航與維安塔台**。過去想替核心加上一條新的安全規則，要不是得整座機場停擺重蓋（重新編譯並重開機），就是直接塞入未受約束的傳統核心模組——只要有一行程式寫錯，整台伺服器就會當場 **Kernel Panic（核心恐慌／藍白當機）**。
- **eBPF 到底是什麼（*Extended Berkeley Packet Filter*）**：把 **eBPF** 想像成一顆**「可熱插拔、且出廠前必經嚴格安檢的微晶片」**。在核心放行任何 eBPF 程式之前，內建的 **Verifier（驗證器，宛如鐵面品管員）** 會逐行檢查所有指令，確保**絕無無窮迴圈**、**絕無越界記憶體存取**——因此它能以原生速度在核心內監控或攔截行為，而且**不用重開機、也不會弄垮機器**。*（小補充：它最初誕生於網路封包過濾 *Packet Filter*，後來被 *Extended* 擴展到能監看行程、檔案、系統呼叫與各種函式。）*
- **LSM 到底是什麼（*Linux Security Modules*）**：把 **LSM** 想像成核心裡每一道敏感門檻前**「早已建好的標準化安檢閘門（旋轉閘機）」**——例如「正要執行程式」、「正要打開檔案」、「正要建立網路連線」。過去只有 SELinux、AppArmor 這類龐大的傳統規則引擎能插上這些閘門；而 **eBPF LSM** 讓 Shirudo 能把已簽章的 eBPF 微晶片直接卡上閘門——只要攻擊者或被劫持的 AI Agent 試圖讀取 `.env` 或啟動 `bash`，閘門就會在動作發生前一刻凍結現場，轉頭問 eBPF 晶片「放行還是攔截？」，就算呼叫者手握 `root` 權限也當場擋下。

| 術語／縮寫 | Python／日常心智模型與在 Shirudo 中的角色 |
| :--- | :--- |
| **使用者空間 vs. 核心與 `syscall` 邊界** | **使用者空間**是你的 `FastAPI` 應用、Python 腳本甚至 `root` Shell 運行的地方；**Linux 核心**則是 OS 最高權限的裁判。所有 OS 操作都要跨越 **`syscall` 邊界**：`subprocess.run()` → `execve()`、`socket.connect()` → `connect()`、`open(..., "w")` → `open(..., O_WRONLY)`。核心拒絕（`-EACCES` / `-EPERM`）在 Python 中會成為 `PermissionError`。 |
| **`upatch` 與 `.upatch`** | **微修補套件（Micropatch）**——Shirudo 免重開機套用安全防護的已簽章獨立補丁**檔案容器**（**並非**使用 namespaces/`cgroups` 隔離行程與檔案系統的 Docker/OCI 執行時期容器，而是像 `.zip` 或 `.mp4` 那樣的封裝格式，好比**「貼上防偽封條的裝甲快遞包裹」**）。它只是一份靜態單一二進位檔（上限 16 MiB），打包了 **BPF upatch**（核心 eBPF 規則或熱修補）或 **Java upatch**（由 JVM 載入的已簽章 Byte Buddy `.jar` 代理）與 ML-DSA-87 簽章，無需重編核心或重建容器映像即可套用。 |
| **eBPF 與 LSM** | **eBPF**（源自網路封包過濾 *Packet Filter*）是核心塔台裡**「可熱插拔、必經安檢的微晶片」**——載入前由內建 **Verifier** 證明無無窮迴圈、無越界記憶體存取，免重開機也不弄垮系統。**LSM**（Linux Security Modules）則是核心敏感門檻前（執行程式、開檔、連網）的**標準化安檢旋轉閘門**；**eBPF LSM** 將已簽章的 eBPF 晶片卡上閘門，就算面對 `root` 也能當場決定放行或攔截。 |
| **`fmod_ret`、`fentry`、`uprobe` 與 BTF** | **`fmod_ret`** 宛如核心裡的 `@unittest.mock.patch`，在有漏洞的核心函式執行前直接回傳錯誤（用於線上 **CVE** 熱修補）。**`fentry`** 掛勾於核心函式入口；**`uprobe`** 掛勾於使用者空間 C 函式（例如 Python `ssl` 底層的 `libssl.so.3`）。**BTF** 就像核心結構體的 `.pyi` 型別存根，讓 eBPF 程式能跨核心版本可攜執行。 |
| **`bpffs` 固定、`xattr`、`inode`、`dentry` 與策略位元** | **`bpffs`** 是虛擬檔案系統，用來**固定（Pin）** eBPF 程式與 Map，防止 CLI 結束後遭記憶體回收（GC）。**`xattr`** 是像 `file.__dict__` 一樣附加在檔案 **`inode`**（OS 唯一檔案記錄）上的鍵值中繼資料，而 **`dentry`** 則是目錄項目（類似 `pathlib.Path`）。**策略位元**（類似 `enum.IntFlag`，如 `0x4`）會自動由所有子行程繼承。 |
| **`unshare()`、`userns`、`BPF_MAP_FREEZE` 與 `BPF Arena`** | **`unshare()`／`userns`** 建立隔離的 Linux UID 命名空間——就像 Linux 權限的 `venv`。**`BPF_MAP_FREEZE`** 將已載入的 eBPF Map 鎖死為唯讀（如同 `types.MappingProxyType`）。**雙緩衝 `BPF Arena`** 是核心與使用者空間之間的無鎖 `mmap` A/B 緩衝區切換。 |
| **JVM、`-javaagent`、`Byte Buddy` 與 `BCJSSE`** | **JVM／`libjvm.so`** 是 Java 的執行引擎（相當於 CPython／`libpython.so`）。**`-javaagent` + `JAVA_TOOL_OPTIONS`** 宛如 `PYTHONPATH` + `sitecustomize.py`，於啟動時自動載入外掛。**Byte Buddy／JDK Class-File API** 在載入時改寫位元組碼（類似猴子補丁或 AST 匯入掛勾），**`JDBC Statement`** 相當於 `cursor.execute(sql)`，而 **`BCJSSE`／`JSSE`** 則是 TLS 提供者（如同 `cryptography` 對比內建 `ssl`）。 |
| **`initrd`、`dm-verity`、`Merkle tree` 與 `UKI`** | **`initrd`** 是開機早期載入 RAM 的小型暫時根檔案系統。**`dm-verity`** 透過 **Merkle tree**（類似 Git 雜湊樹的架構）驗證唯讀磁碟區塊的完整性。**`UKI`** 將核心、`initrd` 與開機參數打包成單一經 **UEFI Secure Boot** 韌體簽章的二進位檔。 |
| **TPM 2.0、`PCR`、`NV Index`、`EK`/`AK`、`Nonce` 與 `TOCTOU`** | **TPM 2.0** 是焊在主機板上的硬體公證晶片。**`PCR`** 與 **`NV Index`**（`0x01818E00`）為僅可附加的雜湊鏈（只能向前 hash-extend，無法抹除）。**`EK`** 是晶片出廠護照；**`AK`** 負責搭配 **`Nonce`**（`secrets.token_hex(32)`）簽署 **`Quote`**（公證狀態快照）。**前後夾擊證明**會在 Quote 前後各檢查一次 NV 暫存器——宛如公證餘額核對，防堵 **`TOCTOU`**（檢查與使用時間差）競態條件。 |
| **軟體簽章、`ML-DSA-87`、`ML-KEM`、`DER`、`CMS` 與 `HSM`** | **軟體簽章**是由離線私鑰（由 **HSM** 伺服器級 YubiKey 保管）蓋出的防偽鋼印，並由開機鎖死的核心憑證驗印。**ML-DSA-87**（FIPS 204）是後量子*簽章*（封裝於二進位 **`DER`**／**`CMS SignedData`**，相對於 `.pem` 純文字）；**ML-KEM**（FIPS 203）則是後量子 *TLS 金鑰交換*。常數時間比對（`hmac.compare_digest()`）可防範時序側通道外洩。 |
| **OCI、`ustar`、`SBOM`/`SPDX`、`OTLP` 與 `UDF`** | **OCI** 是通用製品登錄庫（類似存放已簽章封包的 PyPI／Docker Hub）；**`ustar`** 是標準 `tar`（`tarfile`），以決定性方式打包並附帶 **SPDX SBOM**（如同標準化的 `uv.lock` 相依清單）。**`OTLP`**（`opentelemetry-python` 傳輸協定）將心跳送往 ClickHouse，並由 **`UDF`** 在寫入時執行 `tpm_quote_check`。 |
| **Lean 4、CBMC、Coccinelle 與 `libFuzzer`** | **Lean 4** 證明狀態機數學正確性；**CBMC** 檢查 C 程式碼是否存在記憶體／整數溢位；**Coccinelle** 如同針對 C 語言的 AST 語意檢查與改寫器；**`libFuzzer`／AFL++** 則以變異輸入狂轟解析器（如同強化版 Hypothesis）以揪出崩潰漏洞。 |

---

## 6. 系統架構與核心基礎建設

Shirudo 的威脅模型假設**攻擊者在開機後可能取得任意 `root` 程式碼執行權限**，但仍無法載入未簽章的 eBPF 程式、竄改已固定的安全策略、偽造 TPM 量測紀錄，或欺騙遠端證明（Attestation）。

<figure class="mfig">
  <img src="/images/shirudo/architecture.avif" alt="Shirudo 系統架構圖，展示釘選的 bpf-next 核心、builtin-init 開機早期鎖定流程、bpf2 與 seal LSM 以及使用者空間 CLI" loading="lazy" />
  <figcaption>圖 5 — Shirudo 系統架構：釘選的 <code>bpf-next</code> 核心基礎、開機早期 <code>builtin-init.c</code> 封裝鎖定、<code>bpf2</code> / <code>seal</code> LSM 閘門與使用者空間控制平面。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### 釘選的 `bpf-next` 核心與 Signed-Loader ABI

在 `Makefile.config` 與 `kernel/` 中，Shirudo 釘選了特定的 `bpf-next` 提交版本（`2bf3351c5f89...`），並在編譯時啟用 `CONFIG_LSM="bpf"`、`CONFIG_CRYPTO_MLDSA=y`（核心內建後量子 ML-DSA 支援）與 `CONFIG_BPF_FMODRET_SCAN`（掃描已載入的 `fmod_ret` 掛載點）。該核心整合了 **Signed-Loader ABI**（應用程式二進位介面——已編譯 eBPF 載入器與核心之間精確的二進位結構合約，類似 C 擴充套件的二進位相容性），將 eBPF 載入器程式與其 Map 內容、密碼學簽章嚴格綁定：

- **`bpf_map.sha` 與 `bpf_map.excl_prog_sha`**：確保凍結後的 `__loader.map` 資料與專屬載入器指令，完全符合簽章所覆蓋的雜湊摘要。
- **`bpf_prog_aux.sig`**：將已驗證的簽章狀態附加到核心內部的程式輔助結構上。
- **`.bpf` 金鑰環（`KEY_SPEC_BPF_KEYRING`）**：專用的核心金鑰環，存放維運團隊註冊的 ML-DSA-87 **DER**（Distinguished Encoding Rules——精簡的二進位憑證格式，相對於 Base64 的 `.pem` 純文字格式）X.509 憑證，並在開機後鎖定禁止動態新增。

### 內建的 8 個核心修補程式（`kernel/patches/`）

在 `bpf-next` 之上，Shirudo 於 `kernel/patches/` 維護了 8 個精準的核心修補程式：

1. **`0001-cgroup-security-add-task_cgroup_attach-LSM-hook.patch`**：新增 `task_cgroup_attach` LSM 掛勾，讓 eBPF 策略能管控 **cgroup**（Linux 控制群組，用於行程資源隔離）遷移。
2. **`0002-kbuild-drop-a-.0-sublevel-and-the-rc-suffix-from-the.patch`**：正規化 `KERNELVERSION`，移除 `.0` 子版本號與 `-rc` 後綴以便精確比對版本。
3. **`0018-riscv-build-without-LLVM-s-GlobalMerge-pass.patch`**：在 RISC-V 架構停用 LLVM 的 `GlobalMerge` 最佳化，避免產生與核心修補不相容的重定位（Relocation）。
4. **`0020-tpm-Let-LSMs-inspect-userspace-commands.patch`**：引入 `tpm_command` LSM 掛勾，讓 eBPF LSM 程式能檢查並阻擋來自使用者空間送往 `/dev/tpm*` 的未授權 TPM 指令。
5. **`0021-bpf-Read-security.bpf-xattrs-for-LSM-programs-without-the-callers-permission.patch`**：允許 eBPF LSM 程式直接讀取 `security.bpf.*` 擴展屬性，無須呼叫端行程具備讀取權限。
6. **`0022-bpf-Let-sleepable-LSM-programs-attach-to-the-remaining-inode-hooks.patch`**：讓**可睡眠（Sleepable）**的 eBPF LSM 程式（類似允許在配置記憶體或 I/O 時暫停等待的 `async` 掛勾）能掛載到其餘的 **inode**（虛擬檔案系統 VFS 的唯一檔案中繼資料記錄）生命週期掛勾點。
7. **`0023-bpf-Treat-dentry-d_parent-as-a-trusted-pointer.patch`**：在 eBPF 驗證器中將 `dentry->d_parent`（其中 **`dentry`** 為 VFS 的目錄項目，類似將名稱映射到 inode 的 `pathlib.Path`）標記為可信指標，以支援安全的路徑遍歷策略。
8. **`0024-mm-Let-LSMs-check-read-only-remote-mm-access-under-CAP_PERFMON.patch`**：讓 LSM 能在 **`CAP_PERFMON`**（無須完整 `root` 權限即可控管效能監控與可觀測性存取的 Linux Capability）下管控唯讀的遠端 **`mm_struct`**（核心中描述行程記憶體位址空間的物件）存取（`mm_read_access`）。

### 開機早期鎖定流程（`builtin-init.c`、`bpf/bpf2.c`、`bpf/seal.c`）

系統啟動時（通常位於由 `dm-verity` 保護的 `initrd` 或 `UKI` 內），`shirudo init`（`builtin-init.c`）會在任何不可信的使用者空間行程啟動前，依序執行嚴格的鎖定流程：

1. **`preflight_run()`**：驗證核心組態、TPM 可用性與掛載拓撲。
2. **私有 `bpffs`**：掛載獨立的 `/run/shirudo/bpffs`，與一般 `/sys/fs/bpf` 隔離以防竄改（將 eBPF 物件固定在此處，可確保 CLI 結束後不會遭自動回收）。
3. **`init_bpf_keyring()`**：將維運團隊的 ML-DSA-87 DER 憑證匯入 `KEY_SPEC_BPF_KEYRING`，隨即以 `KEYCTL_RESTRICT_KEYRING` 鎖死金鑰環，確保之後連 `root` 也無法塞入偽造的簽章金鑰。
4. **`seal_label_tree()`**：填入並封裝供 `seal.c` 使用的檔案系統與 Socket 策略標籤。
5. **`lsm_attach()`（`bpf2` + `seal` 與 `bpf_gates`）**：掛載核心的 **`bpf2`**（`bpf/bpf2.c`）與 **`seal`**（`bpf/seal.c`）eBPF LSM 程式。關鍵在於：透過 **`bpf_gates`** 鎖死 `bpf()` 系統呼叫本身是**最後一步**——在 `shirudo init` 載入完自身核心守衛之後才關上大門，此後任何行程（包含 `root`）都無法再載入未簽章的 eBPF 程式或繞過 `bpffs` 固定規則。
6. **執行時期映像、Upatch 還原與 TPM 擴展**：掛載經 `dm-verity` 驗證的執行時期映像檔、還原已保存的簽章 `.upatch` 套件，並將 `shirudo-init` 開機事件擴展寫入 TPM 2.0 NV 暫存器。

<figure class="mfig">
  <img src="/images/shirudo/trust-boundaries.avif" alt="Shirudo 信任邊界圖，呈現離線簽章私鑰與不可信 root 使用者空間、核心 eBPF LSM 閘門及硬體 TPM 2.0 之間的隔離" loading="lazy" />
  <figcaption>圖 6 — Shirudo 信任邊界：透過核心金鑰環封裝、<code>bpf2</code>／<code>seal</code> LSM 與 TPM 2.0 硬體保護，將離線 ML-DSA-87 簽章權限與不可信的 <code>root</code> 使用者空間徹底隔離。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

> **先有雞還是先有蛋 Q&A——「如果連 `root` 都不能載入未簽章的 eBPF，那最初的 eBPF 是誰載入的？為什麼病毒不能隨時自己載入 eBPF？」**
> 1. **在一般 Linux 上，病毒能隨時載入 eBPF 嗎？** 普通使用者不行（`kernel.unprivileged_bpf_disabled=1`，需要 `CAP_BPF` 或 `root` 權限）；**但**在傳統 Linux 上，一旦病毒或攻擊者提權拿到 `root`，確實就能肆意載入惡意 eBPF。
> 2. **在 Shirudo 裡，誰載入最初的 eBPF？** 不是開機後的 `root` Shell，而是作為 **PID 1** 執行的 `shirudo init`（`builtin-init.c`）。它來自**唯讀且經硬體驗證的開機映像**（`UEFI Secure Boot` 搭配經 `dm-verity` 校驗的 `initrd`／`UKI`），在任何應用程式、網路服務或 `root` 登入啟動**之前**就先執行：載入 `.bpf` 金鑰環、掛上 `bpf2` 與 `seal` LSM 守衛，並在**最後一步才親手鎖上 `bpf_gates` 大門**。
> 3. **那維運人員之後要怎麼更新 eBPF？** 開機後，`bpf_gates` 會拒絕所有未簽章的 `bpf()` 呼叫，連 `root` 也不例外（回傳 `-EPERM`）。維運人員必須使用離線 ML-DSA-87 私鑰簽署 `.upatch` 包裹——核心會用開機時已鎖死的公鑰環驗證密碼學封條，因此就算病毒取得 `root` 權限，依然無法偽造或載入惡意 eBPF。

---

## 7. `.upatch` 容器格式、簽章載入器與內建套件

由於開機後 `bpf_gates` 會封鎖任意的 `bpf()` 呼叫，所有執行時期的策略、觀測探針或熱修補都必須包裝在經過簽章的 **`.upatch`** 容器中（`include/shirudo/upatch.h`、`builtin-upatch.c`）。

> **名詞釐清——`.upatch` 容器「不是」Docker 容器**：這裡的「容器（Container）」**並不是**使用 Linux namespaces 與 `cgroups` 隔離行程及檔案系統的 **Docker／OCI 執行時期容器**。
> - **Docker 容器**＝一間**正在運作、附帶水電家具的獨立套房（或貨櫃屋）**，裡面有專屬的隔離行程、檔案系統與 CPU／RAM 資源限制。
> - **`.upatch` 容器**＝一個**貼上防竄改封條的裝甲快遞包裹**（也就是像 `.zip` 或 `.mp4` 一樣的*檔案容器*）：它本質上只是一份靜態的單一二進位檔案（上限 16 MiB），把 eBPF 位元組碼或 Java `.jar`、中繼資料區段，以及分離式的 ML-DSA-87 密碼學封條打包在一起。就算透過 OCI 製品登錄庫（如 Docker Hub 或 GHCR）分發，也只是借用倉庫貨架來運送這只包裹——核心拆封驗章後便直接套用修補，完全不會啟動任何 Docker 容器。

<figure class="mfig">
  <img src="/images/shirudo/upatch-layout.avif" alt="小端序 .upatch 容器二進位佈局圖，顯示 360 位元組的 upatch_header、載入器指令、含 SGTR 尾標的資料區段與分離式 ML-DSA-87 CMS 簽章" loading="lazy" />
  <figcaption>圖 7 — 小端序 <code>.upatch</code> 容器二進位佈局：360 位元組 <code>upatch_header</code>（<code>SHRDUNAP</code>）、eBPF 載入器指令、由 <code>SGTR</code> 尾標索引的已簽章區段，以及分離式 ML-DSA-87 CMS <code>SignedData</code>。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### 二進位格式與防拆分尾標（`include/shirudo/upatch.h`）

`.upatch` 檔案全程採用**小端序（Little-Endian）**（最低有效位元組排在最前面，就像 Python 的 `struct.pack("<Q", ...)`），大小上限為 **16 MiB**，開頭為 **360 位元組的 `struct upatch_header`**（編譯期透過 `BUILD_BUG_ON(sizeof(struct upatch_header) != 360)` 強制驗證——類似編譯期 `assert`，結構大小不符便直接建置失敗）：

```c
#define UPATCH_MAGIC               0x53485244554e4150ULL /* "SHRDUNAP" */
#define UPATCH_SIGNED_TRAILER_MAGIC 0x52544753u          /* "SGTR" le  */
```

檔案內部結構包含：
- **`payload_sha256`**：`insns || data` 的 SHA-256 雜湊值（有別於核心載入器僅對 `insns` 計算的 `excl_prog_hash`）。此摘要會寫入固定物件的 `xattr`、記錄在 TPM NV 暫存器中，並在卸載時作為比對目標。
- **分離式 DER CMS `SignedData`**：使用後量子 **ML-DSA-87**（FIPS 204）演算法對 `insns || data` 產生的簽章。
- **已簽章區段與 `SGTR` 防拆分尾標**：在簽章前附加於 `data` 區塊之後，並透過 `data` 尾端 16 位元組的 `upatch_signed_trailer`（`SGTR`）定位——確保核心的簽章驗證能涵蓋所有中繼資料，同時不干擾 `gen_loader` 執行。支援的區段標籤包含：
  - `NAME`（`UPATCH_SECTION_NAME`）：套件目標名稱。
  - `UPGM`（`UPATCH_SECTION_ATTACH`）：程式掛載中繼資料。
  - `UNLD`（`UPATCH_SECTION_UNLOAD`）：卸載指令，指定目標名稱與預期的 `payload_sha256`。
  - `DCDB`（`UPATCH_SECTION_DECODERS`）：內嵌於套件中的 **Lua 解碼器**，供使用者空間解析遙測事件。
  - `SHPL`（`UPATCH_SECTION_POLICY_LABELS`）：策略標籤對照表（`struct upatch_policy_label_entry`）。
  - `PTYP`（`UPATCH_SECTION_TYPE`）與 `JAVA`（`UPATCH_SECTION_JAR`）：酬載類型識別與已簽章的 Java Agent `.jar`。

### 載入與卸載生命週期（`builtin-upatch.c`）

<figure class="mfig">
  <img src="/images/shirudo/upatch-signed-lifecycle.zh-hant.avif" alt="已簽章 .upatch 生命週期圖，展示 BPF_MAP_FREEZE、BPF_PROG_TYPE_SYSCALL 簽章驗證、BPF_PROG_TEST_RUN 執行、bpffs 固定、TPM NV 擴展與前後夾擊證明" loading="lazy" />
  <figcaption>圖 8 — 已簽章 <code>.upatch</code> 的載入、卸載與前後夾擊證明生命週期：凍結 <code>__loader.map</code>、於核心內驗證 ML-DSA-87、透過 <code>BPF_PROG_TEST_RUN</code> 執行、固定於 <code>bpffs</code>，以及在解除固定前先擴展 TPM <code>0x01818E00</code>。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

1. **BPF 載入路徑**：
   - 建立並填入 `__loader.map`，接著呼叫 **`BPF_MAP_FREEZE`** 將 Map 鎖定為唯讀（就像用 Python `types.MappingProxyType` 包住 `dict`，載入後禁止竄改）。
   - 以 **`BPF_PROG_TYPE_SYSCALL`**（一種允許從核心內部呼叫 `bpf()` 進行 Map 與程式設定的特殊 eBPF 程式類型，由 `bpf_object__gen_loader()` 產生）呼叫 `BPF_PROG_LOAD`，並傳入分離式 ML-DSA-87 **CMS `SignedData`** 簽章；核心會針對 `.bpf`（`KEY_SPEC_BPF_KEYRING`）驗證簽章。
   - 透過 **`BPF_PROG_TEST_RUN`**（`kernel = true`，核心內部用來執行已簽章載入器的測試執行原語）在核心內部執行已驗證的載入器，由它建立目標 Map／程式並完成掛載。
   - 將產生的 Link 與 Map 固定於 `/run/shirudo/bpffs`（避免 CLI 結束後遭回收），寫入 `security.bpf.shirudo.payload` `xattr`，並將 `shirudo-upatch` 事件擴展至 TPM NV 暫存器。
2. **BPF 卸載路徑**：
   - 以 **`verify_only = true`** 載入已簽章的卸載指令——核心只驗證 ML-DSA-87 簽章，**絕不執行載入器**。
   - 對 `security.bpf.shirudo.payload` 執行**常數時間（Constant-time）的 `xattr` 比對**（如同 `hmac.compare_digest()`，防止時序側通道推測）。
   - **先**將 `shirudo-unload` 事件擴展至 TPM NV 暫存器，**再**解除物件固定（Unpin），確保即使在卸載途中發生當機，仍保有不可偽造的稽核軌跡。

### 雙緩衝 Arena 與內建 Upatch 套件（`upatches/`）

高頻率的可觀測性套件（例如 `upatches/kernel-obs/obs_table.h`）採用**無鎖雙緩衝 BPF Arena 資料表**（**BPF Arena** 是直接映射於 eBPF 程式與使用者空間之間的共用記憶體區域——就像 `mmap` A/B 緩衝區切換，核心寫入 A 區時使用者空間讀取 B 區，接著原子切換且零鎖競爭）。專案 `upatches/` 目錄下附帶了多個開箱即用的內建套件：

| 套件名稱 | 用途 | 運作機制 |
| :--- | :--- | :--- |
| **`kernel-obs`** | 全核心系統呼叫、行程、檔案與網路遙測 | eBPF Tracepoint/LSM + 雙緩衝 BPF Arena（`obs_table.h`）+ `DCDB` Lua 解碼器 |
| **`kernel-cve`** | 核心漏洞線上熱修補 | 已簽章的 `fmod_ret` eBPF 掛勾，覆寫存在漏洞的核心函式回傳路徑 |
| **`app-sandbox`** | 細粒度應用程式沙盒隔離 | 綁定 `SHPL` 策略標籤的 eBPF LSM 存取控制 |
| **`tls-pqc-kex`** | 後量子 TLS 金鑰交換強制／觀測 | 核心層級的 Socket 與密碼學協商檢查 |
| **`java-watch`**、**`java-sql-inj`**、**`java-pqc-tls`**、**`java-base64`** | **JVM**（Java Virtual Machine，Java 虛擬機）執行時期檢測與 SQL 注入／PQC TLS／Base64 防護 | 透過使用者空間環境變數 **`JAVA_TOOL_OPTIONS`**（JVM 啟動時自動讀取的標準環境變數）注入已簽章的 `.jar`（`JAVA` 區段）**Java Agent**（於 JVM 啟動時載入的位元組碼插樁外掛）；須注意 Java upatch 運作於使用者空間 JVM 邊界，並非核心 `root` 防護邊界 |

---

## 8. TPM 2.0 量測暫存器、遠端證明與金鑰管理

為了向遠端驗證者證明主機確實以乾淨狀態開機且僅載入授權的 upatch，Shirudo 在 `builtin-attest.c`、`builtin-keys.c`、`builtin-genkey.c` 與 `tools/quote-check/` 中建立了一套僅可附加（Append-only）的硬體量測鏈。

<figure class="mfig">
  <img src="/images/shirudo/attest-evidence.avif" alt="Shirudo TPM 2.0 遠端證明流程圖，顯示 PCR 9 nvpcr-init 錨點、0x01818E00 NV 擴展索引、前後夾擊的 NV certify、AK Quote 與無狀態 quote-check 驗證" loading="lazy" />
  <figcaption>圖 9 — Shirudo TPM 2.0 量測與遠端證明流程：<code>PCR 9</code> <code>nvpcr-init</code> 錨點、受 <code>PolicyOR(written, init)</code> 保護的 <code>0x01818E00</code> NV 擴展暫存器、前後夾擊的 <code>NV certify</code> + <code>AK</code> Quote，以及無狀態的 <code>shirudo-quote-check</code> 驗證器。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### NV 擴展暫存器 `0x01818E00` 與 `PCR 9` 錨點

Shirudo 在 **`0x01818E00`**（定義於 `util/paths.h` 的 `NV_INDEX`）配置了一個 `TPM2_NT_EXTEND` 非揮發性索引。其授權策略結合了 **`PolicyOR(written, init)`** 與 **`PolicySigned`**，並綁定至**每次開機獨立產生的 RSA-3072 NV 寫入金鑰**：

- 開機時，**`PCR 9`** 會記錄一筆 **`nvpcr-init`** 錨點（`nvpcr-init:shirudo:0x1818e00:<hex>`），關閉 `init` 分支並將本次開機的 NV 暫存器實例綁定到量測開機鏈中。
- 核心的 `lsm/tpm_command` 掛勾（`0020-tpm-Let-LSMs-inspect-userspace-commands.patch`）會阻擋未經授權的使用者空間行程對 `0x01818E00` 發送原始 TPM 擴展或取消定義指令。
- 每次生命週期轉換都會將**帶有領域標籤（Domain-tagged）的 SHA-256 事件**同步寫入 TPM NV 暫存器與 `/var/lib/shirudo/eventlog`：
  - `shirudo-init`
  - `shirudo-upatch`
  - `shirudo-unload`
  - `shirudo-tree`
  - `shirudo-key-revoke`

### 前後夾擊證明（Bracketed Attestation）與無狀態驗證

當 `shirudo attest` 產生證明封包時，它會使用 **ECC NIST P-384 證明金鑰（`AK`）** 並以「前後夾擊」方式（如同公證人的前後餘額核對）保護 Quote，徹底消除 **TOCTOU** 競態條件：

1. **前置 `NV certify`**：在產生 Quote 前，先對 `0x01818E00` 目前的值進行認證。
2. **TPM Quote**：搭配呼叫端提供的隨機數（Nonce，如 `secrets.token_hex(32)`），對包含 `PCR 9` 在內的 `PCR` 群組簽署 Quote。
3. **後置 `NV certify`**：在 Quote 完成後再次認證 `0x01818E00`——只要前後兩次摘要完全一致，就能確定證明過程中沒有任何併發的擴展寫入偷偷介入。

維運人員可執行離線的 **`challenge` / `predict` / `verify`** 流程，或將證據導向 **`shirudo-quote-check`**（`tools/quote-check/`）——這是一個**無狀態的串流驗證器**（只靠證明封包即可從頭重播 `/var/lib/shirudo/eventlog` 並核對 TPM Quote 與 NV 認證結果，無須維護主機歷史狀態資料庫）。

### 後量子金鑰產生與簽章撤銷

- **`shirudo genkey`**（`builtin-genkey.c`）：使用 **OpenSSL >= 3.5** 產生 **ML-DSA-87** 金鑰對與 X.509 憑證。
- **金鑰撤銷**（`builtin-keys.c`）：`keys_revoke_image()` 會處理已簽章的組態映像檔，解除受損金鑰的連結、將 `shirudo-key-revoke` 事件寫入 TPM NV 暫存器，並立即清除所有由該撤銷金鑰簽章的作用中 upatch。

---

## 9. OCI 分發、OpenTelemetry 心跳與形式化驗證

### 拉取式 OCI 分發與 `upatch tree`（`builtin-bpm.c`）

Shirudo 透過 **`Beefile`** 清單檔，使用 `shirudo bpm build` 編譯出具備**決定性（Deterministic）的 `.bee` `ustar` 封存檔**（**`ustar`** 為 POSIX 標準的 `tar` 封存格式——類似 Python 的 `tarfile` 模組——此處確保每次建置產出位元完全一致，包含可重現的時間戳記、排序項目與 **SPDX SBOM** 中繼資料，宛如標準化的 `uv.lock`）。機群節點會從 **OCI** 登錄庫（通用製品倉庫，宛如存放已簽章封包的 PyPI 或 Docker Hub）拉取 **`bpm-index:stable`**，並協調僅可附加的 **`upatch tree`**：

- **目標選擇器（Target Selectors）**：規則可依據 `kernel_release_prefix`、`architecture`、`kconfig` 與 `labels` 精準匹配主機。
- **抗當機恢復**：狀態轉換進行中會寫入 **`pending.json`** 日誌（預寫日誌 / WAL），確保主機若在重開機中途斷電，恢復後仍能正確對齊預期的 upatch 狀態。

### OTLP 心跳與 ClickHouse UDF（`builtin-status.c`、`tools/backend/`）

執行 `shirudo status --otel` 會將每台主機的 TPM 遠端證明轉化為持續性的機群健康心跳：

1. 主機使用最新的 **TPM Quote** 簽署心跳內容，並透過 **OTLP HTTP/TLS** 送出（`builtin-status.c`，與 `opentelemetry-python` 相同的傳輸協定）。
2. 後端（`tools/backend/`）利用 ClickHouse 的 **`tpm_quote_check` UDF**（於資料寫入 ClickHouse 分析資料庫時即時執行的自訂驗證函式）檢驗每筆傳入紀錄。
3. 密碼學驗證通過的心跳會進入 **`shirudo.keepalive`** 資料表；遭到竄改、重放（Replay）或未經證明的封包則直接被導流至 **`shirudo.rejected`**。

### 形式化驗證與模糊測試的工程嚴謹度（`testing/`）

很少有執行時期安全代理程式能同時以多層形式化方法背書其 C 與 eBPF 程式碼。Shirudo 的 `testing/` 目錄整合了四大互補的驗證支柱：

| 驗證層級 | `testing/` 中的規模 | 證明或捕捉的問題 |
| :--- | :--- | :--- |
| **Lean 4** | **15 個模組**（如 `TreeSync.lean`），並以 `leanchecker` 與 `nanoda_bin` 雙重覆驗 | `upatch tree` 狀態轉換與協調不變量的數學正確性 |
| **CBMC** | **180 個有界模型檢查測試（Harnesses）**（**171 個作用中證明**） | 證明 C 語言解析器與標頭檔不存在緩衝區溢位、整數溢位與未定義行為 |
| **Coccinelle** | **59 條語意修補規則** | 自動化強制執行核心與使用者空間 C 程式碼不變量及安全 API 用法 |
| **libFuzzer / AFL++** | **34 個模糊測試目標（Fuzz Targets）** | 覆蓋率導向的模糊測試引擎，透過餵入變異或畸形輸入來揭露 `.upatch` 標頭、`SGTR` 尾標、`.bee` 封存檔與事件日誌中的解析器崩潰及記憶體漏洞 |

---

## 10. 實作指南：Shirudo 快速上手與端對端 CLI 工作流程

如果你想先在不配置本地硬體的情況下體驗 Shirudo，Isovalent 在瀏覽器中提供了互動式環境：[Shirudo Getting Started Lab](https://labs.isovalent.com/#/lab/shirudo-getting-started)。若要在本地端完整演練整個生命週期，Shirudo 的官方快速指南會啟動一台本地測試目標虛擬機（VM），並套用與正式環境完全相同的核心 LSM 與 TPM 策略。

### 前置需求與從原始碼建置

本地端快速上手需要一台 `x86-64` 或 `arm64` 架構的 Linux 主機，並具備以下環境：可讀寫 `/dev/kvm` 的 **KVM**（Kernel-based Virtual Machine，Linux 內建的硬體虛擬化模組）、將 `ulimit -l` 設為 `unlimited`（讓 Shirudo 鎖定敏感記憶體分頁避免置換到磁碟）、Docker 或 Podman、**QEMU**（開源虛擬機模擬器）、**`swtpm`**（Software TPM，用於測試的軟體模擬 TPM 2.0 裝置——如同 Python 測試中用 `moto` 模擬 AWS）、**`dracut`**（負責打包開機早期使用的 **`initrd`** 初始記憶體磁碟的工具）、`jq`、`openssl`（3.5+），以及具備 BPF 目標且位於 `/usr/bin/clang` 的 `clang`/LLVM 23 工具鏈。在 Ubuntu 24.04 上，`dracut` 060 還需要建立一個符號連結，讓 `systemd-pcrphase-initrd.service` 能找到對應的執行檔：

```bash
sudo ln -s systemd-pcrextend /usr/lib/systemd/systemd-pcrphase
```

在 `shirudo` 原始碼根目錄下，抓取釘選的 CI 核心產物、編譯目標端／CLI 二進位檔（`shirudo`）與操作者端的簽章輔助工具（`shirudo-build`），並將兩者加入 **`PATH`**（Shell 搜尋可執行檔的路徑環境變數）：

```bash
testing/vm/kernel-artifact.sh fetch
make
make shirudo-build
export PATH="$PWD:$PWD/tools/shirudo-build:$PATH"
```

將簽章邏輯隔離在 `tools/shirudo-build/shirudo-build` 中，可確保私鑰處理程式碼永遠不會被部署到目標主機上。

### 啟動測試目標 VM 並驗證 `root` 權限隔離

啟動名為 `quickstart` 的本地測試 VM（指令碼會自動建置 Ubuntu 磁碟映像、`dm-verity` 執行時期映像、包含 `shirudo` 的 `initrd`，以及一組拋棄式 ML-DSA-87 金鑰對）：

```bash
make -C testing vm VM_NAME=quickstart
make -C testing vm-ssh VM_NAME=quickstart
```

進入客體機 Shell（`target#`）後，你可以立刻驗證即使擁有 `root` 權限，也無法繞過 Shirudo 的執行時期身分檢查或讀取已固定的 `bpffs` 狀態：

```bash
# 位於 /usr/local/bin 的非受信任複本，即使以 root 執行也會被拒絕
/usr/local/bin/shirudo status
# -> shirudo: image state: Permission denied

# 直接讀取已固定的 bpffs 檔案同樣會被阻擋
cat /run/shirudo/bpffs/tamper
# -> cat: /run/shirudo/bpffs/tamper: Permission denied

# 只有位於 dm-verity 執行時期映像上的受信任二進位檔（在 vm-ssh 中別名為 shirudo）才能成功
cd /workspace/shirudo
shirudo status
shirudo status --show-full
```

`shirudo status` 會回報 `Status: ok`、各項健康狀態條件（`LsmAttached`、`KeyringSealed`、`ChainIntact`、`UpatchesMeasured`、`TpmMeasured`、`ConfigActive`、`XdpCovered`、`BinariesCovered`、`TreeApplied`）以及竄改嘗試計數（`LoadNotLoader`、`MapCreate`、`BpfCommand`、`ObjGet`）。加上 `--json` 可輸出機器可讀格式，加上 `--check` 則會在狀態為 `tampered` 時回傳結束碼 `1`；加上 `--show-full` 會展開 `.bpf` 金鑰環憑證、錨定在 `PCR 9` 的 TPM `0x01818E00` 雜湊鏈（`Chain`）以及 `/var/lib/shirudo/eventlog`。

### 建置、簽章、載入與 TPM 遠端證明 `.upatch`

回到**操作者主機**，指定自動產生的 ML-DSA-87 金鑰目錄（刻意存放在 `/workspace/shirudo` 之外，使客體機無法讀取私鑰），編譯並簽章範例探針 `testing/fixtures/basic.bpf.c`（`fentry/do_nanosleep`），檢視其 `payload_sha256`，並建立對應的已簽章卸載指令：

```bash
KEYS=/tmp/shirudo-test-vm-private-$(id -u)/operator-keys/keys
shirudo build testing/fixtures/basic.bpf.c --keys-dir "$KEYS" --vmlinux vendor/linux/vmlinux.h -o basic.upatch
shirudo upatch info basic.upatch
PAYLOAD=$(shirudo upatch info --json basic.upatch | jq -r .payload_sha256)
shirudo build --unload basic --payload-sha256 "$PAYLOAD" --keys-dir "$KEYS" -o basic.unload.upatch
```

由於 `/workspace/shirudo` 已共享至客體機，切回**目標機 Shell** 即可載入並檢視已簽章的 `.upatch`：

```bash
shirudo upatch load basic.upatch
shirudo upatch list
shirudo status --show-full
```

載入過程會以已封裝的 `.bpf` 金鑰環驗證簽章，將 `fentry` 連結固定在 `/run/shirudo/bpffs/upatches/basic/link`，擴展 TPM 量測暫存器，並將 `.upatch` 封存至 `/var/lib/shirudo/upatches` 以便下次開機時自動還原。

若要從**操作者主機**以密碼學方式驗證目標機狀態，先產生一個新的 **`nonce`**（隨機一次性挑戰值，確保證明資料為即時產生且不可重放），在**目標機**產出 TPM 簽章的證明文件，再於**操作者主機**執行 `attest predict` 與 `attest verify`：

```bash
# 1. 操作者主機：產生隨機 nonce
NONCE=$(openssl rand -hex 32)
echo "$NONCE"

# 2. 目標機 Shell：將 TPM 簽章證明輸出至共享目錄
shirudo attest --nonce="$NONCE" --output=/mnt/shirudo-out/ev.json

# 3. 操作者主機：預測預期暫存器值並驗證證明
EV=build/test-vm/vms/quickstart/result/ev.json
OWN=build/test-vm/host-bundle-bpf-next-verity/fixtures/own.der
shirudo attest predict --cert="$KEYS/cert.der" --cert="$OWN" --event=load:basic="$PAYLOAD"
shirudo attest verify --evidence="$EV" --nonce="$NONCE" --ak-name="$(jq -r .ak.name "$EV")" --expect-chain=<register-after-events>
```

當簽章、PCR、錨點與事件日誌重播檢查全數通過時，`shirudo attest verify` 會輸出 `verdict: ok` 並回傳結束碼 `0`（若為 `verdict: fail` 則回傳 `1`）。

### 卸載與停止測試 VM

卸載同樣需要符合已載入 `payload_sha256` 的已簽章指令。在**目標機 Shell** 卸載 `basic`、確認封存清單為空並離開；接著在**操作者主機**停止並清理 VM：

```bash
# 目標機 Shell
shirudo upatch unload basic.unload.upatch
shirudo upatch list
exit

# 操作者主機
make -C testing vm-stop VM_NAME=quickstart
make -C testing vm-clean VM_NAME=quickstart
```

請注意，卸載不會讓 TPM 量測暫存器退回先前的值，而是將雜湊鏈推進到第三個狀態值（可透過在 `shirudo attest predict` 同時傳入 `--event=load:basic="$PAYLOAD"` 與 `--event=unload:basic="$PAYLOAD"` 來預測），直到下次重新開機 TPM 重置為止。

---

## 11. 給安全與系統工程師的關鍵啟示

1. **核心層級的 `root` 權限分離**：透過在 `builtin-init.c` 中封裝 `KEY_SPEC_BPF_KEYRING` 並將 `bpf_gates` 放在最後掛載，Shirudo 成功把「載入未簽章 eBPF」從 `root` 的能力集中剝離，讓離線保存的 ML-DSA-87 金鑰成為真正的策略權威根源。
2. **先稽核、再卸載**：先將事件擴展寫入 `0x01818E00` *再*解除 upatch 固定，並以前後兩次 `NV certify` 夾擊 TPM Quote，精準封堵了執行時期遠端證明常見的 TOCTOU（檢查時間與使用時間差）漏洞。
3. **將形式化驗證視為一等公民**：在開源專案中同時交付 15 個 Lean 4 模組、171 個有效 CBMC 證明、59 條 Coccinelle 規則與 34 個模糊測試目標，為基礎設施級別的安全工具樹立了極高的工程標竿。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo (GitHub Repository)</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>
