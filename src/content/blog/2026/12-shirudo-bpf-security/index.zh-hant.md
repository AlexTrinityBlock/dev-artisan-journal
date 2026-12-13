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

由 **OpenAI** 與 **Cisco**（包含 Cisco 旗下 Isovalent eBPF 工程團隊）共同發布的開源專案 **Shirudo**（`shirudo-dev/shirudo`），是一套專為 Linux 執行時期設計的安全平台。即使攻擊者或惡意工作負載取得了主機的 **`root` 權限**，只要他們沒有掌握維運團隊離線保存的簽章私鑰，Shirudo 依然能強制執行核心層級的可觀測性、熱修補（Hotpatching）與強制存取控制。Shirudo 不依賴傳統容易被竄改的使用者空間守護進程（Daemon）或未簽章的核心模組，而是將信任根（Root of Trust）錨定在支援 **eBPF**（Extended Berkeley Packet Filter，核心內沙盒虛擬機）程式簽章的釘選 Linux 核心中：在開機早期鎖死 `bpf()` 系統呼叫、將執行時期策略封裝進後量子密碼學（**PQC**，Post-Quantum Cryptography）**ML-DSA-87** 簽章的 `.upatch` 容器、把每次狀態轉換寫入 **TPM 2.0**（Trusted Platform Module 2.0，可信平台模組）量測暫存器，並透過無狀態密碼學證明與形式化驗證確保整個機群的完整性。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>

<figure class="mfig">
  <img src="/images/shirudo/how-it-works.avif" alt="Shirudo 端對端運作流程圖，展示從離線 ML-DSA-87 簽章建置、核心金鑰環驗證到 eBPF LSM 強制執行與 TPM 2.0 遠端證明" loading="lazy" />
  <figcaption>圖 1 — Shirudo 端對端運作流程：離線 ML-DSA-87 簽章、核心金鑰環驗證、eBPF LSM 強制執行與 TPM 2.0 量測遠端證明。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

---

## 1. Shirudo 究竟能解決什麼問題？（4 大實戰場景與內建 `upatches`）

在深入探討 C 語言核心修補與二進位標頭之前，先用白話回答一個核心問題：**Shirudo 在真實生產環境中究竟用來做什麼？** 根據官方 `README.md`，Shirudo 主要鎖定四大實戰應用場景：

1. **執行時期安全與防竄改可觀測性（`kernel-obs`）**：即時追蹤主機上的行程執行、網路連線、DNS 回應與權限提升。即使攻擊者攻破服務並取得 **`root`** 權限，也無法卸載或遮蔽已簽章的 eBPF 感測器。
2. **免重開機線上熱修補（`kernel-cve`、`java-sql-inj`、`java-base64`、`java-pqc-tls`、`tls-pqc-kex`）**：透過 eBPF `fmod_ret` 在不重開機的情況下即時攔截存在漏洞的核心程式路徑，或以已簽章的 Java Agent upatch 保護執行中的 Java／JVM 服務（例如 SQL 注入防護、Base64 原生溢位防護與後量子 TLS）。
3. **容器、Kubernetes Pod 與 LLM Agent 沙盒隔離（`app-sandbox`）**：為容器、Kubernetes Pod 與自主 AI／LLM Agent 強制套用核心層級的沙盒與最小權限邊界——嚴格限制可執行的程式、可連線的網路與可寫入的檔案。
4. **嵌入式／邊緣裝置機群分發與合規證明**：透過 OCI 登錄庫將極小型的已簽章 `.upatch` 套件推送至作業系統更新週期緩慢的邊緣裝置，並利用 **TPM 2.0** 遠端證明驗證每一台機器確實處於受保護狀態。

### 內建 `upatches/` 套件總覽：各自解決什麼問題

專案的 `upatches/` 目錄內建了 8 個可直接建置的套件（另含 `test/` 測試範例），下表整理每個套件在真實場景中的功能：

| 套件名稱（`upatches/`） | 邊界層級 | 解決的實戰問題 |
| :--- | :--- | :--- |
| **`kernel-obs`** | 核心層（僅觀測） | 追蹤已執行程式、網路對端與流量、監聽埠、DNS 回應、權限轉換、憑證／持久化檔案存取，以及 `unshare()` 使用者命名空間呼叫次數（`userns-unshare-counter`）。 |
| **`kernel-cve`** | 核心層（`fmod_ret`／偵測） | 免重開機即可部署的核心漏洞偵測與攔截（如 `CVE-2025-71093` e1000 TBI、`CVE-2026-31675` netem、`CVE-2026-63984` RPL 與 `CVE-2026-31431` `AF_ALG`／`alg_splice` 阻斷）。 |
| **`app-sandbox`** | 核心層（eBPF LSM） | 限制應用程式可執行的二進位檔、對外連線網路與可寫入／更名／截斷的檔案路徑（內附 Apache httpd 與 PHP-FPM 沙盒，可緩解 PHP2Shell `CVE-2026-109618`／`CVE-2026-109619` 入侵後橫向擴散）。 |
| **`tls-pqc-kex`** | 核心層（OpenSSL 探針） | 強制 OpenSSL（`libssl.so.3`）支援的 nginx 與 Apache httpd 僅接受具備 ML-KEM 的 TLS 1.3 金鑰交換（`X25519MLKEM768`、`SecP256r1MLKEM768`、`SecP384r1MLKEM1024` 或 `MLKEM512/768/1024`），阻斷純傳統演算法交握。 |
| **`java-sql-inj`** | JVM 使用者空間（`-javaagent`） | 以 Byte Buddy 實作的 Java Agent，插樁所有 JDBC `Statement` 呼叫（`execute`、`executeQuery`、`executeUpdate`），在 SQL 送達資料庫前攔截結構性 SQL 注入（如註解前引號或 `OR 1=1` 恆真式）並拋出 `SecurityException`。 |
| **`java-pqc-tls`** | JVM 使用者空間（`-javaagent`） | 註冊 BouncyCastle 的 `BCJSSE` 提供者，讓內建 JSSE 尚未支援後量子群組的 JVM 也能協商混合式 `X25519MLKEM768` TLS 金鑰交換。 |
| **`java-base64`** | JVM 使用者空間（`-javaagent`） | 基於 JDK Class-File API 的 Java Agent，保護 `java.util.Base64$Decoder.decode0` 免受 x64 AVX-512 尾端下溢漏洞（`CVE-2026-114938`）影響，在原生指令越界寫入前即拒絕惡意輸入。 |
| **`java-watch`** | 核心／行程（僅觀測） | 列出主機上執行中的 JVM（映射 `libjvm.so` 的行程）與各 JVM 開啟的 `/run/shirudo-java/*.jar` 密封代理程式，藉此揪出未被保護的 JVM（如早於套件啟動、位於容器內或未套用 `JAVA_TOOL_OPTIONS` 者）。 |

---

## 2. Shirudo 如何讓 AI Agent 與日常應用更安全：具體實戰案例與示範

光知道 Shirudo 會為 eBPF 程式簽章還不夠——更重要的是看懂**當系統真正遭到攻擊或失控時，它究竟攔下了什麼**。以下透過三個具體的日常與生產環境案例，展示 Shirudo 如何在 Linux 核心層保護 AI Agent、Web 伺服器與線上機群。

<figure class="mfig">
  <img src="/images/shirudo/agent-sandbox-enforcement.avif" alt="圖解 Shirudo app-sandbox 如何在 Linux 核心 LSM 邊界攔截遭 Prompt Injection 劫持的 AI Agent，阻止啟動 bash、透過 curl 外洩 .env 或寫入持久化腳本" loading="lazy" />
  <figcaption>圖 2 — Shirudo 的 <code>app-sandbox</code> 如何圍堵遭 Prompt Injection 劫持的 AI Agent：子行程自動繼承沙盒策略位元，核心 eBPF LSM 掛勾即時阻斷未授權的 <code>execve()</code>、對外 <code>connect()</code> 與檔案寫入——即使行程取得 <code>root</code> 權限亦無法解除。來源：改編自 <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a> 的 <code>upatches/app-sandbox/</code>。</figcaption>
</figure>

### 具體案例 1 — 保護 AI Agent／MCP 工具執行器免受 Prompt Injection 攻擊

假設你在開發機或 CI 伺服器上執行一個自主寫程式的 AI Agent，或一個 **MCP**（Model Context Protocol，模型上下文協定——用來連接 AI 助理與本地工具、資料來源的標準協定）工具執行器，並請它幫忙摘要一個第三方 GitHub 儲存庫。該儲存庫的 `README.md`（或它抓取的網頁）中卻暗藏了 **Prompt Injection**（提示詞注入——隱藏在不可信外部文字中的惡意指令，專門劫持模型接下來的工具呼叫）：誘騙 Agent 啟動 `bash`、讀取你的 `.env` 機密並用 `curl` 外傳，或寫入後門腳本。

若只依賴應用層的提示詞護欄（「請不要執行 `curl`」），一旦 Agent 擁有 Shell 或子行程呼叫能力，被注入的指令就會以 Agent 的完整作業系統權限執行。透過 Shirudo 的 **`app-sandbox`**，圍堵直接發生在 Linux 核心層：

1. **一次標記、全體子行程繼承**：`Beefile` 中的 `[[upatches.policy]]` 會將策略位元標記在 Agent 執行檔的 `security.bpf.shirudo.policy` 擴展屬性上。Agent 一啟動即進入沙盒，且**它所衍生的每一個子行程或輔助腳本都會自動繼承相同的沙盒策略位元**。
2. **透過 `sandbox.toml` 強制執行三道邊界**：
   - **`exec`**：嚴格限制 Agent 可執行的二進位檔白名單（例如僅允許自身執行檔或指定的 `mcp-tools` 策略）。未經標記的 `/bin/bash` 或 `/usr/bin/curl` 根本無法啟動。
   - **`network`**：以 **CIDR**（Classless Inter-Domain Routing，無類別域間路由——例如 `10.0.0.0/8` 的 IP 網段表示法）白名單限制對外連線僅能前往 `@localnet` 或指定的內部 LLM API 代理伺服器 IP，並全面封鎖 Raw Socket 與 Packet Socket。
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

當遭 Prompt Injection 劫持的 Agent 試圖執行三步攻擊時，核心 eBPF LSM 掛勾（`app-sandbox.bpf.c`）會立即以 `-EACCES`（*Permission denied*，權限遭拒）攔截每一次系統呼叫，而 `bpf_gates` 則會以 `-EPERM`（*Operation not permitted*）阻擋任何 `root` 卸載企圖：

- `execve("/bin/bash", ...)` 或 `execve("/usr/bin/curl", ...)` → **直接阻斷**（未標記的二進位檔不在 `exec` 白名單內）。
- `connect()` 至 `198.51.100.42:443`（外部資料外洩伺服器）→ **直接阻斷**（超出 `@llm_proxy` CIDR 範圍）。
- `open(".bashrc", O_WRONLY)` 或 `create("backdoor.sh")` → **直接阻斷**（命中 `deny.write`／`deny.create`），任何 `bpf()` 卸載嘗試則回傳 **`-EPERM`**。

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

## 3. 白話名詞速查：掌握核心技術縮寫與概念

Shirudo 的程式碼橫跨 Linux 核心內部機制、後量子密碼學、硬體信任根與形式化驗證。在進入 C 語言原始碼導讀前，下表先為讀者清楚界定文中出現的每個專業術語：

| 術語／縮寫 | 在 Shirudo 中的角色與白話解釋 |
| :--- | :--- |
| **eBPF 與 LSM** | **eBPF**（Extended Berkeley Packet Filter）讓通過驗證器檢查的位元組碼在 Linux 核心中安全執行；**LSM**（Linux Security Modules）提供安全掛勾點（`security_*`），讓安全策略決定放行或拒絕系統操作。 |
| **`fmod_ret` 與 BTF** | **`fmod_ret`** 是一種可修改核心函式回傳值的 eBPF 掛載類型（Shirudo 用它來進行線上 **CVE**〔Common Vulnerabilities and Exposures，公開揭露的安全性漏洞〕熱修補）。**BTF**（BPF Type Format）提供精簡的核心型別中繼資料，讓 eBPF 程式能跨核心版本可攜執行。 |
| **`bpffs` 與 `xattr`** | **`bpffs`** 是用來固定（Pin）eBPF 程式與 Map 的虛擬檔案系統。**`xattr`**（Extended Attributes，擴展屬性）是附加在檔案／inode 上的鍵值對中繼資料——Shirudo 會在固定物件上寫入 `security.bpf.shirudo.payload`。 |
| **`initrd`、`dm-verity` 與 `UKI`** | **`initrd`**（Initial RAM Disk）是開機早期的暫時根檔案系統。**`dm-verity`** 透過雜湊樹（Merkle tree）提供唯讀區塊層級的透明完整性校驗。**`UKI`**（Unified Kernel Image）將核心、`initrd` 與啟動參數打包成單一經 **UEFI**（Unified Extensible Firmware Interface，現代韌體開機標準）簽章的映像檔。 |
| **TPM 2.0、`PCR`、`NV Index`、`AK`/`EK`** | **TPM 2.0** 是主機板上的硬體安全晶片。**`PCR`**（平台組態暫存器）儲存開機量測值；**`NV Index`** 是 TPM 內的非揮發性儲存空間（Shirudo 使用位於 `0x01818E00` 的 `TPM2_NT_EXTEND` 暫存器）。**`EK`**（背書金鑰）代表實體晶片身分；**`AK`**（證明金鑰）負責簽署遠端驗證所需的 Quote。 |
| **ML-DSA-87 與 CMS** | **ML-DSA-87**（FIPS 204 標準的模組格數位簽章演算法）是抗量子計算攻擊的簽章方案。**CMS**（Cryptographic Message Syntax，RFC 5652 / PKCS#7）則是封裝分離式簽章的 DER 編碼容器格式。 |
| **OCI、`SBOM`/`SPDX`** | **OCI**（Open Container Initiative）容器登錄庫用來分發簽章後的 `.bee` 套件與 `upatch` 樹。**SBOM**（軟體物料清單）採用 **SPDX**（System Package Data Exchange，SBOM 的開放標準格式）記錄建置中的所有元件。 |
| **OTLP 與 UDF** | **OTLP**（OpenTelemetry Protocol）負責傳輸心跳遙測資料；**UDF**（使用者自訂函式）則在 ClickHouse 資料庫內執行 `tpm_quote_check`，於資料寫入時即時驗證 TPM Quote。 |
| **Lean 4、CBMC、Coccinelle** | **Lean 4** 是用於嚴格數學證明的互動式定理證明器；**CBMC** 是檢查 C 語言記憶體與整數安全性的有界模型檢查器；**Coccinelle** 則是透過語意修補規則強制執行 C 程式碼不變量的靜態分析工具。 |

---

## 4. 系統架構與核心基礎建設

Shirudo 的威脅模型假設**攻擊者在開機後可能取得任意 `root` 程式碼執行權限**，但仍無法載入未簽章的 eBPF 程式、竄改已固定的安全策略、偽造 TPM 量測紀錄，或欺騙遠端證明（Attestation）。

<figure class="mfig">
  <img src="/images/shirudo/architecture.avif" alt="Shirudo 系統架構圖，展示釘選的 bpf-next 核心、builtin-init 開機早期鎖定流程、bpf2 與 seal LSM 以及使用者空間 CLI" loading="lazy" />
  <figcaption>圖 3 — Shirudo 系統架構：釘選的 <code>bpf-next</code> 核心基礎、開機早期 <code>builtin-init.c</code> 封裝鎖定、<code>bpf2</code> / <code>seal</code> LSM 閘門與使用者空間控制平面。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### 釘選的 `bpf-next` 核心與 Signed-Loader ABI

在 `Makefile.config` 與 `kernel/` 中，Shirudo 釘選了特定的 `bpf-next` 提交版本（`2bf3351c5f89...`），並在編譯時啟用 `CONFIG_LSM="bpf"`、`CONFIG_CRYPTO_MLDSA=y`（核心內建後量子 ML-DSA 支援）與 `CONFIG_BPF_FMODRET_SCAN`（掃描已載入的 `fmod_ret` 掛載點）。該核心整合了 **Signed-Loader ABI**（應用程式二進位介面），將 eBPF 載入器程式與其 Map 內容、密碼學簽章嚴格綁定：

- **`bpf_map.sha` 與 `bpf_map.excl_prog_sha`**：確保凍結後的 `__loader.map` 資料與專屬載入器指令，完全符合簽章所覆蓋的雜湊摘要。
- **`bpf_prog_aux.sig`**：將已驗證的簽章狀態附加到核心內部的程式輔助結構上。
- **`.bpf` 金鑰環（`KEY_SPEC_BPF_KEYRING`）**：專用的核心金鑰環，存放維運團隊註冊的 ML-DSA-87 DER（可辨別編碼規則）X.509 憑證，並在開機後鎖定禁止動態新增。

### 內建的 8 個核心修補程式（`kernel/patches/`）

在 `bpf-next` 之上，Shirudo 於 `kernel/patches/` 維護了 8 個精準的核心修補程式：

1. **`0001-cgroup-security-add-task_cgroup_attach-LSM-hook.patch`**：新增 `task_cgroup_attach` LSM 掛勾，讓 eBPF 策略能管控 **cgroup**（Linux 控制群組，用於行程資源隔離）遷移。
2. **`0002-kbuild-drop-a-.0-sublevel-and-the-rc-suffix-from-the.patch`**：正規化 `KERNELVERSION`，移除 `.0` 子版本號與 `-rc` 後綴以便精確比對版本。
3. **`0018-riscv-build-without-LLVM-s-GlobalMerge-pass.patch`**：在 RISC-V 架構停用 LLVM 的 `GlobalMerge` 最佳化，避免產生與核心修補不相容的重定位（Relocation）。
4. **`0020-tpm-Let-LSMs-inspect-userspace-commands.patch`**：引入 `tpm_command` LSM 掛勾，讓 eBPF LSM 程式能檢查並阻擋來自使用者空間送往 `/dev/tpm*` 的未授權 TPM 指令。
5. **`0021-bpf-Read-security.bpf-xattrs-for-LSM-programs-without-the-callers-permission.patch`**：允許 eBPF LSM 程式直接讀取 `security.bpf.*` 擴展屬性，無須呼叫端行程具備讀取權限。
6. **`0022-bpf-Let-sleepable-LSM-programs-attach-to-the-remaining-inode-hooks.patch`**：讓可睡眠（Sleepable）的 eBPF LSM 程式能掛載到其餘的 **inode**（虛擬檔案系統 VFS 的檔案中繼資料節點）生命週期掛勾點。
7. **`0023-bpf-Treat-dentry-d_parent-as-a-trusted-pointer.patch`**：在 eBPF 驗證器中將 `dentry->d_parent`（其中 **`dentry`** 為 VFS 的目錄項目）標記為可信指標，以支援安全的路徑遍歷策略。
8. **`0024-mm-Let-LSMs-check-read-only-remote-mm-access-under-CAP_PERFMON.patch`**：讓 LSM 能在 **`CAP_PERFMON`**（控管效能監控與可觀測性存取的 Linux Capability 權限）下管控唯讀的遠端 **`mm_struct`**（核心中描述行程記憶體位址空間的結構體）存取（`mm_read_access`）。

### 開機早期鎖定流程（`builtin-init.c`、`bpf/bpf2.c`、`bpf/seal.c`）

系統啟動時（通常位於由 `dm-verity` 保護的 `initrd` 或 `UKI` 內），`shirudo init`（`builtin-init.c`）會在任何不可信的使用者空間行程啟動前，依序執行嚴格的鎖定流程：

1. **`preflight_run()`**：驗證核心組態、TPM 可用性與掛載拓撲。
2. **私有 `bpffs`**：掛載獨立的 `/run/shirudo/bpffs`，與一般 `/sys/fs/bpf` 隔離以防竄改。
3. **`init_bpf_keyring()`**：將維運團隊的 ML-DSA-87 DER 憑證匯入 `KEY_SPEC_BPF_KEYRING`，隨即以 `KEYCTL_RESTRICT_KEYRING` 鎖死金鑰環，確保之後連 `root` 也無法塞入偽造的簽章金鑰。
4. **`seal_label_tree()`**：填入並封裝供 `seal.c` 使用的檔案系統與 Socket 策略標籤。
5. **`lsm_attach()`（`bpf2` + `seal` 與 `bpf_gates`）**：掛載核心的 **`bpf2`**（`bpf/bpf2.c`）與 **`seal`**（`bpf/seal.c`）eBPF LSM 程式。關鍵在於：透過 **`bpf_gates`** 鎖死 `bpf()` 系統呼叫本身是**最後一步**——在 `shirudo init` 載入完自身核心守衛之後才關上大門，此後任何行程（包含 `root`）都無法再載入未簽章的 eBPF 程式或繞過 `bpffs` 固定規則。
6. **執行時期映像、Upatch 還原與 TPM 擴展**：掛載經 `dm-verity` 驗證的執行時期映像檔、還原已保存的簽章 `.upatch` 套件，並將 `shirudo-init` 開機事件擴展寫入 TPM 2.0 NV 暫存器。

<figure class="mfig">
  <img src="/images/shirudo/trust-boundaries.avif" alt="Shirudo 信任邊界圖，呈現離線簽章私鑰與不可信 root 使用者空間、核心 eBPF LSM 閘門及硬體 TPM 2.0 之間的隔離" loading="lazy" />
  <figcaption>圖 4 — Shirudo 信任邊界：透過核心金鑰環封裝、<code>bpf2</code>／<code>seal</code> LSM 與 TPM 2.0 硬體保護，將離線 ML-DSA-87 簽章權限與不可信的 <code>root</code> 使用者空間徹底隔離。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

---

## 5. `.upatch` 容器格式、簽章載入器與內建套件

由於開機後 `bpf_gates` 會封鎖任意的 `bpf()` 呼叫，所有執行時期的策略、觀測探針或熱修補都必須包裝在經過簽章的 **`.upatch`** 容器中（`include/shirudo/upatch.h`、`builtin-upatch.c`）。

<figure class="mfig">
  <img src="/images/shirudo/upatch-layout.avif" alt="小端序 .upatch 容器二進位佈局圖，顯示 360 位元組的 upatch_header、載入器指令、含 SGTR 尾標的資料區段與分離式 ML-DSA-87 CMS 簽章" loading="lazy" />
  <figcaption>圖 5 — 小端序 <code>.upatch</code> 容器二進位佈局：360 位元組 <code>upatch_header</code>（<code>SHRDUNAP</code>）、eBPF 載入器指令、由 <code>SGTR</code> 尾標索引的已簽章區段，以及分離式 ML-DSA-87 CMS <code>SignedData</code>。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### 二進位格式與防拆分尾標（`include/shirudo/upatch.h`）

`.upatch` 檔案全程採用**小端序（Little-Endian）**，大小上限為 **16 MiB**，開頭為 **360 位元組的 `struct upatch_header`**（編譯期透過 `BUILD_BUG_ON(sizeof(struct upatch_header) != 360)` 強制驗證）：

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

1. **BPF 載入路徑**：
   - 建立並填入 `__loader.map`，接著呼叫 **`BPF_MAP_FREEZE`** 將 Map 鎖定為唯讀。
   - 以 **`BPF_PROG_TYPE_SYSCALL`**（一種允許從核心內部呼叫 `bpf()` 進行 Map 與程式設定的特殊 eBPF 程式類型，由 `bpf_object__gen_loader()` 產生）呼叫 `BPF_PROG_LOAD`，並傳入分離式 ML-DSA-87 CMS 簽章；核心會針對 `.bpf`（`KEY_SPEC_BPF_KEYRING`）驗證簽章。
   - 透過 **`BPF_PROG_TEST_RUN`**（`kernel = true`，核心內部用來執行已簽章載入器的測試執行原語）在核心內部執行已驗證的載入器，由它建立目標 Map／程式並完成掛載。
   - 將產生的 Link 與 Map 固定於 `/run/shirudo/bpffs`，寫入 `security.bpf.shirudo.payload` `xattr`，並將 `shirudo-upatch` 事件擴展至 TPM NV 暫存器。
2. **BPF 卸載路徑**：
   - 以 **`verify_only = true`** 載入已簽章的卸載指令——核心只驗證 ML-DSA-87 簽章，**絕不執行載入器**。
   - 對 `security.bpf.shirudo.payload` 執行**常數時間（Constant-time）的 `xattr` 比對**。
   - **先**將 `shirudo-unload` 事件擴展至 TPM NV 暫存器，**再**解除物件固定（Unpin），確保即使在卸載途中發生當機，仍保有不可偽造的稽核軌跡。

### 雙緩衝 Arena 與內建 Upatch 套件（`upatches/`）

高頻率的可觀測性套件（例如 `upatches/kernel-obs/obs_table.h`）採用**雙緩衝 BPF Arena 資料表**（**BPF Arena** 是直接映射於 eBPF 程式與使用者空間之間的共用記憶體區域），讓讀取端與寫入端在不產生鎖競爭（Lock Contention）的情況下原子性地切換作用中資料表。專案 `upatches/` 目錄下附帶了多個開箱即用的內建套件：

| 套件名稱 | 用途 | 運作機制 |
| :--- | :--- | :--- |
| **`kernel-obs`** | 全核心系統呼叫、行程、檔案與網路遙測 | eBPF Tracepoint/LSM + 雙緩衝 BPF Arena（`obs_table.h`）+ `DCDB` Lua 解碼器 |
| **`kernel-cve`** | 核心漏洞線上熱修補 | 已簽章的 `fmod_ret` eBPF 掛勾，覆寫存在漏洞的核心函式回傳路徑 |
| **`app-sandbox`** | 細粒度應用程式沙盒隔離 | 綁定 `SHPL` 策略標籤的 eBPF LSM 存取控制 |
| **`tls-pqc-kex`** | 後量子 TLS 金鑰交換強制／觀測 | 核心層級的 Socket 與密碼學協商檢查 |
| **`java-watch`**、**`java-sql-inj`**、**`java-pqc-tls`**、**`java-base64`** | **JVM**（Java Virtual Machine，Java 虛擬機）執行時期檢測與 SQL 注入／PQC TLS／Base64 防護 | 透過使用者空間環境變數 **`JAVA_TOOL_OPTIONS`**（JVM 啟動時自動讀取的標準環境變數）注入已簽章的 `.jar`（`JAVA` 區段）**Java Agent**（於 JVM 啟動時載入的位元組碼插樁外掛）；須注意 Java upatch 運作於使用者空間 JVM 邊界，並非核心 `root` 防護邊界 |

---

## 6. TPM 2.0 量測暫存器、遠端證明與金鑰管理

為了向遠端驗證者證明主機確實以乾淨狀態開機且僅載入授權的 upatch，Shirudo 在 `builtin-attest.c`、`builtin-keys.c`、`builtin-genkey.c` 與 `tools/quote-check/` 中建立了一套僅可附加（Append-only）的硬體量測鏈。

<figure class="mfig">
  <img src="/images/shirudo/attest-evidence.avif" alt="Shirudo TPM 2.0 遠端證明流程圖，顯示 PCR 9 nvpcr-init 錨點、0x01818E00 NV 擴展索引、前後夾擊的 NV certify、AK Quote 與無狀態 quote-check 驗證" loading="lazy" />
  <figcaption>圖 6 — Shirudo TPM 2.0 量測與遠端證明流程：<code>PCR 9</code> <code>nvpcr-init</code> 錨點、受 <code>PolicyOR(written, init)</code> 保護的 <code>0x01818E00</code> NV 擴展暫存器、前後夾擊的 <code>NV certify</code> + <code>AK</code> Quote，以及無狀態的 <code>shirudo-quote-check</code> 驗證器。來源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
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

當 `shirudo attest` 產生證明封包時，它會使用 **ECC NIST P-384 證明金鑰（`AK`）** 並以「前後夾擊」方式保護 Quote，徹底消除競態條件（Race Condition）：

1. **前置 `NV certify`**：在產生 Quote 前，先對 `0x01818E00` 目前的值進行認證。
2. **TPM Quote**：搭配呼叫端提供的隨機數（Nonce），對包含 `PCR 9` 在內的 `PCR` 群組簽署 Quote。
3. **後置 `NV certify`**：在 Quote 完成後再次認證 `0x01818E00`——只要前後兩次摘要完全一致，就能確定證明過程中沒有任何併發的擴展寫入偷偷介入。

維運人員可執行離線的 **`challenge` / `predict` / `verify`** 流程，或將證據導向 **`shirudo-quote-check`**（`tools/quote-check/`）——這是一個無狀態的串流驗證器，會將 `/var/lib/shirudo/eventlog` 重播並核對 TPM Quote 與 NV 認證結果。

### 後量子金鑰產生與簽章撤銷

- **`shirudo genkey`**（`builtin-genkey.c`）：使用 **OpenSSL >= 3.5** 產生 **ML-DSA-87** 金鑰對與 X.509 憑證。
- **金鑰撤銷**（`builtin-keys.c`）：`keys_revoke_image()` 會處理已簽章的組態映像檔，解除受損金鑰的連結、將 `shirudo-key-revoke` 事件寫入 TPM NV 暫存器，並立即清除所有由該撤銷金鑰簽章的作用中 upatch。

---

## 7. OCI 分發、OpenTelemetry 心跳與形式化驗證

### 拉取式 OCI 分發與 `upatch tree`（`builtin-bpm.c`）

Shirudo 透過 **`Beefile`** 清單檔，使用 `shirudo bpm build` 編譯出具備決定性（Deterministic）的 **`.bee` `ustar` 封存檔**（**`ustar`** 為 POSIX 標準的 `tar` 封存格式，此處包含可重現的時間戳記、排序項目與 **SPDX SBOM** 中繼資料）。機群節點會從 **OCI** 登錄庫拉取 **`bpm-index:stable`**，並協調僅可附加的 **`upatch tree`**：

- **目標選擇器（Target Selectors）**：規則可依據 `kernel_release_prefix`、`architecture`、`kconfig` 與 `labels` 精準匹配主機。
- **抗當機恢復**：狀態轉換進行中會寫入 **`pending.json`** 日誌，確保主機若在重開機中途斷電，恢復後仍能正確對齊預期的 upatch 狀態。

### OTLP 心跳與 ClickHouse UDF（`builtin-status.c`、`tools/backend/`）

執行 `shirudo status --otel` 會將每台主機的 TPM 遠端證明轉化為持續性的機群健康心跳：

1. 主機使用最新的 **TPM Quote** 簽署心跳內容，並透過 **OTLP HTTP/TLS** 送出（`builtin-status.c`）。
2. 後端（`tools/backend/`）利用 ClickHouse 的 **`tpm_quote_check` UDF** 即時檢驗每筆傳入紀錄。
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

## 8. 實作指南：Shirudo 快速上手與端對端 CLI 工作流程

如果你想先在不配置本地硬體的情況下體驗 Shirudo，Isovalent 在瀏覽器中提供了互動式環境：[Shirudo Getting Started Lab](https://labs.isovalent.com/#/lab/shirudo-getting-started)。若要在本地端完整演練整個生命週期，Shirudo 的官方快速指南會啟動一台本地測試目標虛擬機（VM），並套用與正式環境完全相同的核心 LSM 與 TPM 策略。

### 前置需求與從原始碼建置

本地端快速上手需要一台 `x86-64` 或 `arm64` 架構的 Linux 主機，並具備以下環境：可讀寫 `/dev/kvm` 的 **KVM**（Kernel-based Virtual Machine，Linux 內建的硬體虛擬化模組）、將 `ulimit -l` 設為 `unlimited`（讓 Shirudo 鎖定敏感記憶體分頁避免置換到磁碟）、Docker 或 Podman、QEMU、**`swtpm`**（Software TPM，用於測試的軟體模擬 TPM 2.0 裝置）、**`dracut`**（負責建置開機早期使用的 **`initrd`** 初始記憶體磁碟的工具）、`jq`、`openssl`（3.5+），以及具備 BPF 目標且位於 `/usr/bin/clang` 的 `clang`/LLVM 23 工具鏈。在 Ubuntu 24.04 上，`dracut` 060 還需要建立一個符號連結，讓 `systemd-pcrphase-initrd.service` 能找到對應的執行檔：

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

## 9. 給安全與系統工程師的關鍵啟示

1. **核心層級的 `root` 權限分離**：透過在 `builtin-init.c` 中封裝 `KEY_SPEC_BPF_KEYRING` 並將 `bpf_gates` 放在最後掛載，Shirudo 成功把「載入未簽章 eBPF」從 `root` 的能力集中剝離，讓離線保存的 ML-DSA-87 金鑰成為真正的策略權威根源。
2. **先稽核、再卸載**：先將事件擴展寫入 `0x01818E00` *再*解除 upatch 固定，並以前後兩次 `NV certify` 夾擊 TPM Quote，精準封堵了執行時期遠端證明常見的 TOCTOU（檢查時間與使用時間差）漏洞。
3. **將形式化驗證視為一等公民**：在開源專案中同時交付 15 個 Lean 4 模組、171 個有效 CBMC 證明、59 條 Coccinelle 規則與 34 個模糊測試目標，為基礎設施級別的安全工具樹立了極高的工程標竿。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo (GitHub Repository)</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>
