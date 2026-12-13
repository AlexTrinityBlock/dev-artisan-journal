---
title: "Muse AI 沙盒安全與 Meta AI Agent 防護架構深度解析：Secure VM、Sentinel 與雙重原則"
description: "深入拆解 Meta Muse AI 的多層沙盒安全架構（systemd-nspawn、LUKS、execd + seccomp、eBPF 污點出站追蹤、hatch-authd、Sentinel 與 Stripe Link），並結合 Meta《Agents Rule of Two》與 LlamaFirewall 研究。"
pubDate: 2026-12-12T08:57:13+01:00
category: "AI Security"
tags: ["muse-ai", "meta-ai", "ai-security", "sandboxing", "prompt-injection", "llamafirewall"]
keywords: ["Muse AI 安全架構", "Muse Secure VM", "Sentinel", "hatch-authd", "Agents Rule of Two", "LlamaFirewall", "eBPF 污點追蹤", "憑證代理", "提示詞注入防禦", "AI Agent 沙盒"]
featured: false
author: "Alex Trinity"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Meta Muse AI 官方安全架構圖，展示 Muse Secure VM、hatch-authd 與 Sentinel 策略閘道"
---

# Muse AI 沙盒安全與 Meta AI Agent 防護架構深度解析：Secure VM、Sentinel 與雙重原則

自主 AI Agent 徹底顛覆了傳統軟體的威脅模型。當你將電子郵件信箱、行事曆、OAuth 連接器、無頭瀏覽器與 Linux Shell 交給語言模型時，它不再只是無狀態的文字生成器，而是一個必須同時處理不可信外部輸入與高敏個人憑證的無人值守操作員。在 Meta 針對 Muse AI 發布的安全工程長文（*How We Built Safety Into Muse*，2026 年 9 月）中，團隊開宗明義地指出核心假設：**系統必須預設 Agent 隨時可能透過所讀取的資料遭受攻擊，並透過確定性邊界確保被劫持的推理迴圈無法升級為憑證外洩或未授權的外部操作**。若想了解 Muse 的中小企業工作流、Spaces 與實測表現，可參閱總覽文章：[Muse AI (Meta)：個人與中小企業 AI Agent 深度評測](/zh-hant/blog/2026/12-muse-ai/)。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse" target="_blank" rel="noopener noreferrer">Security and Safety for AI Agents: Our Approach with Muse (How We Built Safety Into Muse)</a> · <a href="https://ai.meta.com/blog/practical-ai-agent-security/" target="_blank" rel="noopener noreferrer">Agents Rule of Two: A Practical Approach to AI Agent Security</a> · <a href="https://arxiv.org/abs/2505.03574" target="_blank" rel="noopener noreferrer">LlamaFirewall: An open source guardrail system for building secure AI agents (arXiv:2505.03574)</a> · <a href="https://ai.meta.com/blog/ai-defenders-program-llama-protection-tools/" target="_blank" rel="noopener noreferrer">Sharing new open source protection tools and advancements in AI privacy and security</a></p>

<figure class="mfig-frame"><img src="/images/muse-ai-sandbox-security/fig01-trust-boundaries-zh-hant.svg" alt="單色四層信任邊界架構圖，展示 Muse Secure VM、主機側權限分離核心、Sentinel 權限中樞與外部邊界" width="1160" height="468" loading="eager" /><figcaption>FIG 01 // Muse AI 四層權限分離架構：不可信執行環境被鎖定於 systemd-nspawn，而憑證、安全分類器與出站策略皆駐留於主機側。</figcaption></figure>

---

## 1. 威脅模型：為何傳統 Agent 沙盒擋不住提示詞注入？

早期多數 Agent 框架會將 CLI 工具、瀏覽器驅動與 API 金鑰放在與推理迴圈相同的執行環境中。一旦外部郵件或網頁夾帶**間接提示詞注入（Indirect Prompt Injection）**，被誘導的模型便能直接讀取 `~/.ssh`、環境變數中的 OAuth 權杖，甚至改寫本機工具腳本來外洩私密資料。

Meta 的安全架構將提示詞注入視為**尚未解決的模型層級固有弱點**，而非靠系統提示詞就能消除的問題。因此，Muse 在單一雲端專屬 VM 內強制切分出**兩個彼此隔離的安全網域**：

1. **不可信執行單元（`systemd-nspawn` Runtime Cell）：** 承載 `Hatch` 常駐程式（Muse 內部執行框架代號）、使用者工作區檔案、自訂 Skill 與所有 Agent 執行的二進位程式。
2. **主機側安全服務（Runtime Cell 外部的 `systemd` 單元）：** 負責憑證儲存（`hatch-authd`）、安全分類器（`hatch-safety`）、權限分離工作者（`privsep`）、持久狀態庫（`PostgreSQL`）與唯一授權中樞（**Sentinel**）——從執行單元內部完全無法直接存取。

<figure class="mfig-frame"><img src="/images/muse-ai-sandbox-security/official-safety-architecture.avif" alt="Meta 官方 Muse AI 安全與防護架構圖，標示使用者控制、Runtime Cell、hatch-authd 與 Sentinel" width="1280" height="612" loading="lazy" /><figcaption>FIG 02 // Meta 官方 Muse AI 安全架構圖，完整呈現 nspawn 執行單元、主機側守護進程與外部服務之間的隔離邊界。來源：Meta (muse.ai/blog)。</figcaption></figure>

---

## 2. Muse Secure VM：基於 `systemd-nspawn` 的核心層級隔離

每位 Muse 使用者都擁有獨立的雲端 Linux 虛擬機，內建瀏覽器與足夠編譯程式碼、執行排程任務及多子代理協作的運算資源。在該 VM 內部，**執行單元（Runtime Cell）** 透過標準 Linux 核心原語進行嚴格鎖定：

| 隔離層級 | Muse Secure VM 實作機制 | 核心安全保證 |
| :--- | :--- | :--- |
| **容器與使用者命名空間** | `systemd-nspawn` 將容器內 `root` 映射至主機非特權使用者 | 容器內 `uid 0` **不等於**主機 `root`，無法觸及主機金鑰或 Sentinel 狀態 |
| **檔案系統與靜態加密** | 獨立 Debian rootfs + **LUKS** 磁碟加密 | 工作區與長期記憶檔案靜態加密，與主機側系統單元完全分離 |
| **系統呼叫過濾** | `execd` 代理強制執行嚴格 `seccomp` 白名單 | 禁用 `io_uring` 等高風險核心攻擊面 |
| **Linux 權能裁剪** | 移除高危核心 Capabilities | 禁用 `CAP_SYS_PTRACE`（阻斷行程注入與窺探）與 `CAP_NET_ADMIN`（阻斷網路篡改） |
| **虛擬網路與出站攔截** | 專屬 `veth` 介面並強制導向 **eBPF 代理** | 杜絕 Raw Socket 繞過，確保 100% 出站封包皆經過 Sentinel 審查 |

透過剝離 `CAP_SYS_PTRACE`、`CAP_NET_ADMIN` 與 `io_uring`，即便執行單元內部的惡意腳本或被劫持的自建工具也無法窺探主機行程、竄改路由表或發動核心旁路攻擊。

---

## 3. 憑證隔離：`hatch-authd`、`privsep` 與 `SO_PEERCRED`

在 Muse 中，**語言模型與執行單元永遠看不到真實的 API 金鑰、OAuth Refresh Token 或密碼**。Meta 透過三個駐留於主機側、並以 Unix Domain Socket 通訊的元件達成此目標：

- **`privsep`（決定憑證程式碼的執行位置）：** 內建連接器的 CLI 在執行單元內僅作為薄型轉發器，負責解析型別參數並開啟呼叫者已有權存取的檔案，隨即透過 Unix Socket 將參數與 File Descriptor 傳遞給主機側受 `systemd` 沙盒保護的 `privsep` 工作者。即使提示詞注入誘導 Agent 修改容器內程式碼，也無法篡改主機側連接器邏輯。
- **`hatch-authd`（決定呼叫者可取得哪些憑證）：** 第三方服務的 OAuth 權杖與密碼皆加密儲存於使用者自己的 VM 內（而非集中存放於 Meta 伺服器）。每筆經由 Unix Socket 送達的請求，都必須經過 Linux 核心層級的 **`SO_PEERCRED`** 與 **PeerACL** 驗證，並精準綁定呼叫端的 **cgroup** 身分——行事曆工作者無法僅靠修改請求參數就向 `authd` 索取信箱憑證。
- **憑證代理（Credential Surrogation）：** `hatch-authd` 不會將真實憑證交給工作者或執行單元，而是簽發一組不透明的**代理憑證（Surrogate Token）**。唯有當具體網路請求通過 Sentinel 審查後，Sentinel 才會在**出站網路邊界即時替換（Just-in-Time Insertion）**為真實權杖。即便攻擊者透過提示詞注入要求 Agent 印出所有環境變數與金鑰，取得的也只是毫無用處的代幣。

---

## 4. Sentinel：唯一權限中樞、污點出站追蹤與 Stripe Link

**Sentinel** 作為獨立於 Muse 本體之外的主機側代理，是所有**連接器操作**與**網路出站請求**的唯一權限仲裁者。Muse 只能「提議」動作，唯有 Sentinel 能「批准」執行。

### L4/L7 網路授權與 DNS 解析後 SSRF 防護
來自執行單元的所有網路流量皆透過 `userns`、`veth` 邊界與 **eBPF** 過濾導向 Sentinel 正向代理。Sentinel 同時檢查 Layer 4 與 Layer 7 欄位——包含主機名稱、解析後最終目標 IP、連接埠、協定、HTTP 方法、路徑與解碼後請求內容。特別關鍵的是，Sentinel 會在 **DNS 解析完成後執行 SSRF 驗證**，防止外觀看似公開的網域解析至私有內網或雲端中繼資料端點（`169.254.169.254`）。

### eBPF LSM 污點出站追蹤（Tainted Egress）
若每次 HTTP GET 都彈窗要求使用者確認，將迅速導致審批疲勞；但若全面放行，則會敞開資料外洩大門。Muse 透過核心層級的**污點追蹤**取得平衡：

1. 每個工具執行行程啟動時皆處於**乾淨（Clean）**狀態。
2. 系統結合 **eBPF cgroup 程式**（負責網路歸因）與掛載於 **Linux Security Module (LSM) Hook** 的 eBPF 程式，一旦行程讀取使用者私密資料，核心便將其標記為**已污染（Tainted）**。
3. **乾淨行程**存取符合嚴格邊界白名單的目標時，可依自動放行策略順暢執行。
4. **已污染或無法驗證的行程**將立即喪失自動放行資格，強制退回 **Human-in-the-Loop (HITL)** 人工審批流程。

### 獨立用戶端 HITL 審批與 Link by Stripe
當 Sentinel 判定需要人工確認時，執行會立刻暫停，並由 Sentinel **直接向 Muse 用戶端 UI 發送審批對話框**——完全繞過與 LLM 的對話視窗。使用者可授予嚴格的能力憑證（**單次、工作階段限定、任務限定、限時或永久**），且嚴格綁定特定連接器與目標。

<figure class="mfig-frame"><img src="/images/muse-ai-sandbox-security/official-sentinel-checkout.avif" alt="Muse AI 官方 Sentinel 結帳審批畫面，結合 Link by Stripe 與金額上限確認" width="960" height="960" loading="lazy" /><figcaption>FIG 03 // Sentinel 結帳審批介面：在釋出 Link by Stripe 單次虛擬卡前，系統會於對話視窗外強制暫停並要求使用者核對商家與總金額。來源：Meta (muse.ai/blog)。</figcaption></figure>

在電商結帳場景中，Meta 與 **Link by Stripe** 合作（後續將支援 Shop Pay），每次交易皆動態簽發一張**單次使用的虛擬卡號**，並將其鎖定於**特定商家、特定金額上限與極短有效時間**。即便結帳過程遭遇提示詞注入攔截，該卡號也無法被移作他用。

---

## 5. 信箱衛生、瀏覽器 CDP 隔離與漏洞賞金計畫

將 Agent 接入主要電子信箱與真實瀏覽器，會帶來兩條最危險的提權路徑：**經由信箱接管其他帳號**，以及**網頁 DOM 夾帶提示詞注入**。

### 電子郵件連接器過濾（OTP 與重設連結防護）
個人信箱經常收到一次性驗證碼（OTP）、密碼重設連結與免密碼登入連結（Magic Links）。若被劫持的 Agent 能讀取這些內容，就能連鎖接管使用者在網路上的其他帳號。為此，Muse 的郵件連接器透過**確定性規則過濾器與專用分類器模型雙重把關**，在資料進入模型上下文之前即自動剔除 OTP 與重設連結。

### 瀏覽器代理與無障礙樹隔離
Muse 在虛擬化層後方運行真實的 Chromium 瀏覽器，並由專屬瀏覽器子代理透過嚴格限制的介面操作：
- **CDP 代理與無原始 DOM 權限：** Chrome DevTools Protocol (CDP) 由執行單元外部的代理控管，瀏覽器子代理僅能看見**無障礙樹快照（Accessibility Tree Snapshot）**，無法讀取原始 DOM——因此無法竊取自動填入的密碼或隱藏屬性。
- **全面禁用頁面腳本執行：** 禁止在頁面上下文執行 JavaScript、禁用瀏覽器行程內的 `exec` 呼叫，並關閉 DevTools。
- **接管與填表時自動暫停 Agent：** 當 `hatch-authd` 注入帳號密碼，或當使用者啟動**即時瀏覽器接管（Live Takeover）**（例如手動通過 **Cloudflare Turnstile** 人機驗證）時，Agent 會立即暫停且完全無法觀察或操作頁面。
- **多模態分類器與惡意網址封鎖：** 獨立分類器持續掃描 DOM 文字、網頁圖片/媒體、下載檔案、高風險表單送出與無關個資外洩，並同步比對 Meta 既有的惡意網址威脅情資庫。

### 漏洞賞金與 Muse Confidential VM
Meta 透過持續的 Agentic Red Teaming 壓力測試打磨防線，並正式開放**公開漏洞賞金計畫（Bug Bounty）**，針對有效回報提供最高 **\$300,000 美元**獎金——其中針對單一使用者的有效提示詞注入攻擊最高可獲 **\$130,000 美元**。此外，Meta 正加速推進 **Muse Confidential VM** 的外部程式碼稽核，目標是透過密碼學與可驗證機制，確保連 Meta 自身維運人員都無法檢視使用者 VM 內的任何資料。

---

## 6. 串聯 Meta 更宏觀的 AI Agent 安全研究體系

Muse 的沙盒設計並非孤立的工程實踐，而是直接將 Meta AI Research 於 2025 至 2026 年發表的兩大核心安全框架落地至生產環境：**Agents Rule of Two** 與 **LlamaFirewall**。

### Agents Rule of Two（打破「致命三要素」）
在 *Agents Rule of Two: A Practical Approach to AI Agent Security* 一文中，Meta 借鑑 Chromium 的 Rule of 2 與 Simon Willison 提出的「Lethal Trifecta（致命三要素）」，訂立了一項簡潔卻極具約束力的架構鐵律：**在單一工作階段中，自主 AI Agent 最多只能同時滿足以下三項特性的其中兩項**：

- **[A] 處理不可信輸入**（讀取外部郵件、網頁、第三方文件）
- **[B] 存取敏感系統或私密資料**（個人檔案、企業資料庫、認證金鑰）
- **[C] 改變系統狀態或對外通訊**（發送郵件、呼叫寫入 API、執行付款）

若 Agent 同時具備 **A + B + C** 且缺乏結構性閘道，藏在 **[A]** 中的惡意指令就能讀取 **[B]** 並經由 **[C]** 外洩。當 Muse 這類個人助理在實務上必須同時觸及三者時，Meta 的原則要求必須**在架構上打斷全自動鏈條**——這正是 Muse 透過 `hatch-authd`（將原始憑證移出 **[B]**）、`eBPF LSM` 污點追蹤與 Sentinel 獨立 HITL 審批（強制卡控 **[C]**）所實現的工程解法。

### LlamaFirewall：即時多層護欄防禦系統
在 *LlamaFirewall: An open source guardrail system for building secure AI agents*（`arXiv:2505.03574`，隸屬 Meta 開源 PurpleLlama 計畫）中，Meta 提出了一套與 Muse 主機側 `hatch-safety` 高度互補的即時護欄管線：

| 安全框架／層級 | 核心防禦機制 | 鎖定緩解的威脅 |
| :--- | :--- | :--- |
| **Agents Rule of Two** | 架構不變量：限制自主會話最多只能同時具備 `{不可信輸入, 敏感資料, 外部行動}` 中的兩項 | 端到端間接提示詞注入與資料外洩鏈 |
| **LlamaFirewall — PromptGuard 2** | 輕量級 BERT 分類器（提供 22M 與 86M 參數版本） | 低延遲攔截直接提示詞注入與通用越獄攻擊 |
| **LlamaFirewall — AlignmentCheck** | 即時思維鏈（CoT）稽核器，比對推理步驟與使用者原始意圖是否偏離 | 間接提示詞注入與多步驟目標劫持（Goal Hijacking） |
| **LlamaFirewall — CodeShield** | 高速線上靜態分析引擎（整合 Semgrep 與正則規則） | 防止程式開發 Agent 生成不安全或具漏洞的程式碼 |
| **Muse Secure VM + Sentinel** | `systemd-nspawn`、`seccomp`、`SO_PEERCRED`、`eBPF` 污點出站、HITL 與 Stripe Link | 當模型層護欄被繞過時，嚴格鎖定系統爆炸半徑 |

將這些層級並置觀察，便能看清 Meta 對生產級 AI Agent 安全的核心論點：**模型對齊與分類器負責降低攻擊成功率，而作業系統隔離、憑證代理與確定性出站策略，則負責在防線被突破時將損害封鎖在最小邊界之內**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse" target="_blank" rel="noopener noreferrer">Security and Safety for AI Agents: Our Approach with Muse (muse.ai/blog)</a> · <a href="https://ai.meta.com/blog/practical-ai-agent-security/" target="_blank" rel="noopener noreferrer">Agents Rule of Two: A Practical Approach to AI Agent Security (ai.meta.com)</a> · <a href="https://arxiv.org/abs/2505.03574" target="_blank" rel="noopener noreferrer">LlamaFirewall: An open source guardrail system for building secure AI agents (arXiv:2505.03574)</a> · <a href="https://ai.meta.com/blog/ai-defenders-program-llama-protection-tools/" target="_blank" rel="noopener noreferrer">Sharing new open source protection tools and advancements in AI privacy and security (ai.meta.com)</a> · <a href="https://github.com/meta-llama/PurpleLlama/tree/main/LlamaFirewall" target="_blank" rel="noopener noreferrer">GitHub: meta-llama/PurpleLlama/LlamaFirewall</a> · <a href="https://meta-llama.github.io/PurpleLlama/LlamaFirewall/" target="_blank" rel="noopener noreferrer">LlamaFirewall Official Documentation</a> · <a href="/zh-hant/blog/2026/12-muse-ai/">Muse AI (Meta)：架構、工作流與實測總覽</a></p>
