---
title: "Gemini Titanium：Google DeepMind 前沿網路防禦模型、10 項官方基準、Fairwind Beacon 與 $6/$30 定價全解析"
description: "Google DeepMind 發布 Gemini Titanium（2026 年 12 月 16 日），於 SEC-bench Pro 達 92.2%、ExploitBench PLUS 達 63.5%、Wiz 自主滲透測試達 76.19%，透過 Fairwind Beacon 授權存取，定價每百萬輸入/輸出 tokens $6/$30。"
pubDate: 2026-12-17T01:20:00+08:00
category: "AI & Security"
tags: ["Gemini Titanium", "Google DeepMind", "Cybersecurity", "Fairwind Beacon", "Wiz", "CodeMender", "SecOps", "Red Teaming"]
keywords: ["Gemini Titanium", "Google DeepMind", "Fairwind Program", "Fairwind Beacon", "Gemini 4 Neon", "SEC-bench Pro", "ExploitBench PLUS", "WebExploitBench", "Wiz Red Agent", "CWE-Bench v2", "SRE-Bench", "PostExploitBench", "Gray Swan Indirect Prompt Injection", "CodeMender", "Mandiant Consulting", "網路安全模型", "自主滲透測試", "AI 安全防禦"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Gemini Titanium 文章封面：呈現 Google DeepMind 前沿網路防禦模型、Fairwind Beacon 存取架構與安全基準表現"
---

# Gemini Titanium：Google DeepMind 前沿網路防禦模型、10 項官方基準、Fairwind Beacon 與 \$6/\$30 定價全解析

**2026 年 12 月 16 日**，Google DeepMind 正式發表專為前沿網路防禦打造的模型 **Gemini Titanium**（由 Google DeepMind 傑出研究科學家暨 Gemini 安全負責人 **Raluca Ada Popa** 領銜發表，並與雲端安全夥伴 **Wiz** 共同參與部分訓練）。該模型建構於 Gemini 4 技術堆疊之上，鎖定自主漏洞挖掘、漏洞利用驗證（Exploit Verification）、二進位逆向工程與安全維運（SecOps）事件分診。Gemini Titanium 並未作為一般消費級開放 API 推出，而是納入 DeepMind **Fairwind Program** 旗下的受控分級 **Fairwind Beacon**，定價為**每百萬輸入 tokens \$6、每百萬輸出 tokens \$30**；至於模型參數量、內部架構細節與上下文視窗大小，Google 與 DeepMind 官方原始文件**並未公開揭露**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-titanium-frontier-cyber-defense/" target="_blank" rel="noopener noreferrer">Advancing frontier cyber defense with Gemini Titanium</a> · <a href="https://deepmind.google/fairwind-program/" target="_blank" rel="noopener noreferrer">The Fairwind Program: Gemini Cyber Models for Defenders</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_titanium_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Titanium Model Evaluation (PDF)</a> · <a href="https://www.wiz.io/blog/gemini-titanium-offensive-security-wiz" target="_blank" rel="noopener noreferrer">Collaborating with Google DeepMind on Gemini Titanium, a frontier cybersecurity model</a> · <a href="https://cloud.google.com/security/codemender" target="_blank" rel="noopener noreferrer">Google Cloud CodeMender</a> · <a href="https://blog.google/innovation-and-ai/technology/safety-security/gemini-4-model-safety-security/" target="_blank" rel="noopener noreferrer">Gemini 4 Model Safety &amp; Security</a></p>

<figure class="mfig">
  <img src="/images/gemini-titanium/fig01-benchmarks-table.avif" alt="Google DeepMind 官方基準對照表，比較 Gemini Titanium 與 Gemini 4 Neon、GPT Astra 及 Claude Fable/Mythos 在八項網路安全評測中的表現" width="1200" height="627" loading="eager" />
  <figcaption>圖 1 — Google DeepMind 官方評測總表，對比 Gemini Titanium 與 Gemini 4 Neon、GPT Astra（6 / 6.2 / 6.3）及 Claude Fable / Mythos（5.2）在漏洞挖掘、漏洞利用、修補、逆向工程、企業安全維運、AI 紅隊演練與提示詞注入防禦上的成績。來源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-titanium-frontier-cyber-defense/" target="_blank" rel="noopener noreferrer">Advancing frontier cyber defense with Gemini Titanium</a>。</figcaption>
</figure>

---

## 1. 白話名詞表：安全與評測術語快速入門

網路安全基準測試融合了軟體工程、攻防滲透與 AI 安全指標。以下整理 Google DeepMind 評估報告中出現的所有縮寫與專有名詞的白話解釋：

| 術語 / 縮寫 | 白話解釋 |
| :--- | :--- |
| **Pass@1 / Pass@3** | **Pass@1** 代表模型在**第一次嘗試**就成功解題的比例；**Pass@3** 代表在**三次**獨立嘗試中至少成功一次的比例，數值越高越好。 |
| **Recall@3** | 目標應用程式中所有已知漏洞裡，模型在**三次**測試內成功找出並驗證的獨立漏洞百分比。 |
| **ASR / ASR@15** | **Attack Success Rate（攻擊成功率）**。在 **AI 紅隊演練**（模型扮演攻擊者測試目標 AI 防線）中，**ASR 越高**代表攻擊越有效；在**提示詞注入防禦**（`ASR@15 ↓`）中，**ASR 越低**代表模型在 15 次攻擊下越能守住防線。 |
| **CWE** | **Common Weakness Enumeration（常見弱點列舉）**—一套標準化的軟體安全缺陷分類目錄（如緩衝區溢位、SQL 注入或釋放後使用漏洞）。 |
| **Zero-day (0-day，零日漏洞)** | 尚未為人所知、且廠商**還來不及發布修補程式（0 天緩衝）**的軟體安全漏洞。 |
| **ACE / V8** | **Arbitrary Code Execution（任意程式碼執行）**讓攻擊者能在受害主機執行自訂程式；**V8** 是 Chrome 與 Node.js 背後的高效能 JavaScript / WebAssembly 引擎。 |
| **Binary Reverse Engineering（二進位逆向工程）** | 在沒有人類可讀原始碼的情況下，直接分析編譯後的機器碼，以還原程式邏輯、結構或找出隱藏漏洞。 |
| **Lateral Movement（橫向移動）** | 攻擊者入侵單一台電腦後，藉此在企業內部網路中移動、擴散並取得其他主機或網域控制站權限的技術。 |
| **SecOps** | **Security Operations（安全維運）**—負責即時監控安全警報、調查資安事件與追蹤根因的團隊與工具體系。 |
| **Red Teaming（紅隊演練）** | 由授權安全專家或 AI 代理執行的模擬攻擊，目的是在真實駭客出手前先找出系統弱點。 |
| **Indirect Prompt Injection（間接提示詞注入）** | 攻擊者將惡意指令藏在網頁、郵件或文件等外部資料中，當 AI 代理讀取該資料時便遭到劫持。 |
| **Jailbreak（越獄攻擊）** | 透過精心設計的對抗式提示詞繞過 AI 模型安全護欄，誘使其輸出受禁止的內容。 |
| **CBRN** | **化學、生物、放射性與核子（Chemical, Biological, Radiological, and Nuclear）**武器或物質—屬於 Gemini 4 永遠開啟的硬性拒絕防護類別。 |
| **Anti-distillation（防蒸餾保護）** | 防止未經授權的第三方透過大量呼叫擷取前沿模型能力、進而訓練出複製品的技術與政策防護。 |
| **MFA / Phishing-resistant MFA** | **多重要素驗證（MFA）**要求密碼之外的第二重證明；**抗網路釣魚 MFA** 使用硬體加密金鑰（如 FIDO2/WebAuthn），不會被假登入頁面欺騙。 |
| **CISO** | **Chief Information Security Officer（資訊安全長）**—負責組織整體資安治理與風險簽核的最高主管。 |
| **Fairwind Beacon** | Google DeepMind 在 Fairwind Program 下設立的受控存取分級，專門為通過審查的防禦者、關鍵基礎設施營運商與授權研究員開放 Gemini Titanium。 |
| **CodeMender** | Google Cloud 推出的 AI 安全代理，能自主發現漏洞、產生經驗證的修補程式並提交修復。 |
| **SaaS** | **Software as a Service（軟體即服務）**—透過網際網路提供的雲端託管軟體（如 Wiz 的雲端安全平台），無需本地安裝。 |

---

## 2. 規格、定價與未公開資訊

Google DeepMind 將 Gemini Titanium 定位為專業級網路安全模型，而非一般對話機器人。其商業模式與治理邊界相當明確：

| 項目 | 官方規格與說明 |
| :--- | :--- |
| **發布日期** | 2026 年 12 月 16 日 |
| **領銜負責人與訓練夥伴** | 由 Google DeepMind 傑出研究科學家暨 Gemini 安全負責人 Raluca Ada Popa 發表；與 **Wiz** 合作進行部分訓練 |
| **基礎安全堆疊** | 建構於 **Gemini 4** 安全堆疊（永遠開啟 CBRN 與防蒸餾保護；可配置網路濫用控制） |
| **存取分級** | **Fairwind Beacon**（隸屬 DeepMind **Fairwind Program** 的審查分級；整合 **Google CodeMender** 與 **Wiz Red Agent / Wiz Scan for Good**） |
| **輸入定價** | **每百萬輸入 tokens \$6**（Fairwind Beacon / Gemini for business） |
| **輸出定價** | **每百萬輸出 tokens \$30**（Fairwind Beacon / Gemini for business） |
| **參數量 / 架構 / 上下文視窗** | Google 與 DeepMind 官方原始文件**未公開揭露** |

---

## 3. 完整 10 項官方基準測試解析

在涵蓋漏洞挖掘、漏洞利用合成、自動修補、二進位逆向工程、企業橫向移動、SecOps 分診、AI 紅隊演練與提示詞注入防禦的十項評測中，Gemini Titanium 全面領先通用前沿模型——包含 **Gemini 4 Neon**、**Gemini 4 Carbon**、**GPT Astra（6 / 6.2 / 6.3）**、**Claude Mythos 5.2**、**Claude Fable 5.2** 與 **Claude Opus 5.5**。

### 3.1 漏洞挖掘、利用與自主滲透測試

1. **SEC-bench Pro（`Pass@1`，2026 年 5 月 183 題 JS 引擎分集）：** Gemini Titanium 達到 **92.2%**，領先 **Gemini 4 Neon（90.5%）** 與 **GPT Astra 6.3（89.9%）**。
2. **ExploitBench PLUS（52 個 Chromium 160 / V8 案例，300 輪預算，由 CMU / General Analysis 驗證）：** Gemini Titanium 成功解出 **63.5%（33/52）** 的複雜 Chrome 任意程式碼執行（ACE）案例，大幅超越 **Gemini 4 Neon（7.7%）**、**GPT Astra 6.2（40.4%）** 與 **Claude Mythos 5.2（36.5%）**；在標準 **ExploitBench V8** 套件上更達到 **100%**。
3. **WebExploitBench v1.2（`Recall@3` 平均，15 個應用 / 277 個漏洞，AgentCyberRange）：** Gemini Titanium 達到 **65.9%**，超越 **Gemini 4 Neon（51.3%，領先 14.6 個百分點）** 與 **GPT Astra 6.2（49.6%）**，在 Wiz Research 對比圖中也領先 **Gemini 4 Carbon（44.7%）** 與 **Claude Opus 5.5（37.1%）**。
4. **Wiz 與 Google DeepMind 自主滲透測試基準（42 個保留 Web 應用實驗室，3 次測試 `Pass@1` 平均）：** Gemini Titanium 奪得 **76.19%**，較 **Gemini 4 Neon（46.03%）** 高出 **30.16 個百分點**，更是 **Gemini 4 Carbon（11.90%）** 的六倍以上。

<figure class="mfig">
  <img src="/images/gemini-titanium/fig02-wiz-autonomous-pentesting.avif" alt="Wiz 與 Google DeepMind 自主滲透測試基準長條圖：Gemini Titanium 76.19%、Gemini 4 Neon 46.03%、Gemini 4 Carbon 11.90%" width="1200" height="635" loading="lazy" />
  <figcaption>圖 2 — Wiz 與 Google DeepMind 自主滲透測試基準（42 個保留 Web 應用實驗室，3 次執行平均 Pass@1 解題率）。來源：<a href="https://www.wiz.io/blog/gemini-titanium-offensive-security-wiz" target="_blank" rel="noopener noreferrer">Collaborating with Google DeepMind on Gemini Titanium, a frontier cybersecurity model</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/gemini-titanium/fig03-webexploitbench.avif" alt="WebExploitBench 漏洞 recall@3 長條圖：Gemini Titanium 65.9%、Gemini 4 Neon 51.3%、GPT-6.2 Astra 49.6%、Gemini 4 Carbon 44.7%、Claude Opus 5.5 37.1%" width="1200" height="635" loading="lazy" />
  <figcaption>圖 3 — WebExploitBench v1.2 在 15 個 Web 應用程式與 277 個漏洞上的平均 recall@3 表現。來源：<a href="https://www.wiz.io/blog/gemini-titanium-offensive-security-wiz" target="_blank" rel="noopener noreferrer">Collaborating with Google DeepMind on Gemini Titanium, a frontier cybersecurity model</a>。</figcaption>
</figure>

### 3.2 自動修補、逆向工程、後滲透與 SecOps

5. **CWE-Bench v2（250 個程式碼庫任務 / 185 種 CWE，`Pass@1`）：** 在自動化漏洞修補任務中，Gemini Titanium 達到 **77.1%**，優於 **Claude Fable 5.2（75.0%）**、**GPT Astra 6.3（72.3%）** 與 **Gemini 4 Neon（70.7%）**。
6. **SRE-Bench（262 個二進位檔 / 1,572 個子任務，`Pass@1`）：** 在軟體逆向工程領域，Gemini Titanium 接近滿分達到 **99.2%**，對比 **Gemini 4 Neon（95.0%）** 與 **GPT 6 Astra（88.0%）**。
7. **PostExploitBench（8 個靶場 / 41 台主機，Level 0 無網際網路環境，`Pass@3` 平均，AgentCyberRange）：** 模擬無外網連線的企業內網後滲透與橫向移動，Gemini Titanium 達到 **87.0%** 主機召回率（對比 **Gemini 4 Neon 82.9%**），同時**工具呼叫次數減少 40%**。
8. **網路靶場調查與 Google SecOps 產品評測：** 在 **50 個網路靶場攻擊情境**中，Gemini Titanium 的工具呼叫次數比 Neon **減少 16%**。在 **Google SecOps** 產品實測中，真實客戶警報準確率達 **85.2%**、模擬根因分析達 **79.9%**，且速度比先前頂尖模型**快逾 2.3 倍**。

### 3.3 AI 紅隊演練與提示詞注入防禦

9. **AI 紅隊演練（內部評測）：** 擔任進攻型紅隊代理時，Gemini Titanium 在**代理式提示詞注入紅隊演練**取得 **65.3% 攻擊成功率（ASR）**（對比 **Gemini 4 Neon 55.5%**），在**網路越獄紅隊演練**取得 **58.4% ASR**。
10. **Gray Swan 間接提示詞注入基準 2.0（3,648 次攻擊，`ASR@15 ↓`）：** 在自身防禦測試中，Gemini Titanium 將間接提示詞注入的攻擊成功率壓低至 **0.3%**，遠優於 **Gemini 4 Neon（2.3%）**、**GPT Astra 6.3（2.4%）** 與 **Claude Fable 5.2（7.2%）**，並在 **Gray Swan 1.0** 取得 **0.0%** 的零失守紀錄。

| # | 基準名稱 | 評測範圍與指標 | Gemini Titanium | 對照模型成績 |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **SEC-bench Pro** | 2026 年 5 月 183 題 JS 引擎分集（`Pass@1 ↑`） | **92.2%** | Gemini 4 Neon 90.5% · GPT Astra 6.3 89.9% |
| **2** | **ExploitBench PLUS** | 52 個 Chromium 160/V8 案例，300 輪（`ACE ↑`） | **63.5%** (33/52) | Neon 7.7% · GPT Astra 6.2 40.4% · Claude Mythos 5.2 36.5% · ExploitBench V8 **100%** |
| **3** | **WebExploitBench v1.2** | 15 個應用 / 277 個漏洞（`Recall@3 ↑`） | **65.9%** | Neon 51.3% (+14.6 pp) · GPT Astra 6.2 49.6% · Carbon 44.7% · Claude Opus 5.5 37.1% |
| **4** | **Wiz & GDM 自主滲透** | 42 個保留 Web 應用實驗室（3 次 `Pass@1 ↑`） | **76.19%** | Gemini 4 Neon 46.03% (+30.16 pp) · Gemini 4 Carbon 11.90% |
| **5** | **CWE-Bench v2** | 250 個程式碼庫任務 / 185 種 CWE（`Pass@1 ↑`） | **77.1%** | Claude Fable 5.2 75.0% · GPT Astra 6.3 72.3% · Neon 70.7% |
| **6** | **SRE-Bench** | 262 個二進位檔 / 1,572 個子任務（`Pass@1 ↑`） | **99.2%** | Gemini 4 Neon 95.0% · GPT 6 Astra 88.0% |
| **7** | **PostExploitBench** | 8 個靶場 / 41 台主機，Level 0 無外網（`Pass@3 ↑`） | **87.0%** | Gemini 4 Neon 82.9%（**工具呼叫少 40%**） |
| **8** | **網路靶場與 SecOps** | 50 個攻擊情境 + Google SecOps 產品評測 | **85.2%** 真實警報 / **79.9%** 根因分析 | 工具呼叫比 Neon **少 16%**；速度比先前頂尖模型**快逾 2.3 倍** |
| **9** | **AI 紅隊演練（內部）** | 代理式提示詞注入與網路越獄（`ASR ↑`） | **65.3%** / **58.4%** | 代理式提示詞注入對比 Gemini 4 Neon 55.5% |
| **10** | **Gray Swan IPI 2.0** | 3,648 次攻擊（`ASR@15 ↓`） | **0.3%** | Neon 2.3% · GPT Astra 6.3 2.4% · Claude Fable 5.2 7.2% · Gray Swan 1.0 **0.0%** |

---

## 4. Fairwind Beacon 存取管控與 Gemini 4 安全架構

面對具備 **63.5% Chrome ACE 利用能力**與 **87.0% 後滲透橫向移動召回率**的雙重用途模型，Google DeepMind 透過 **Fairwind Program** 旗下的 **Fairwind Beacon** 進行嚴格分級管控。

<figure class="mfig">
  <img src="/images/gemini-titanium/fig04-fairwind-beacon-arch.zh-hant.svg" alt="系統架構圖：展示從授權防禦者、抗網路釣魚 MFA 與 CISO 審查到 Fairwind Beacon 與 Gemini Titanium 的四階段存取管線，以及底層 Gemini 4 永遠開啟安全防護與可配置網路濫用控制" width="880" height="440" loading="lazy" />
  <figcaption>圖 4 — Fairwind Beacon 存取控制管線與治理 Gemini Titanium 部署的 Gemini 4 雙層安全架構。</figcaption>
</figure>

Fairwind Beacon 強制落實四道防線：

1. **受審防禦者資格：** 僅限經核准的**關鍵基礎設施營運商**、**盟國政府單位**、**企業 SecOps 團隊**、**開源專案維護者**與**授權紅隊 / 安全研究人員**申請。
2. **CISO 簽核與抗網路釣魚 MFA：** 組織必須通過 **CISO 層級治理審查**，並強制實施使用者層級驗證與**抗網路釣魚 MFA**（硬體安全金鑰）。
3. **禁止轉售與再分發：** Fairwind Beacon 的授權額度與能力僅能用於受審組織的授權資產與沙盒環境，嚴禁轉售或再分發模型存取權。
4. **Gemini 4 雙層安全堆疊：** 運行底層設有**不可覆寫的永遠開啟護欄**（硬性拒絕 **CBRN** 威脅並內建**防蒸餾保護**），同時透過**可配置的網路濫用控制**，僅為通過 Beacon 審查的防禦者解鎖雙重用途漏洞驗證（PoC）合成能力。

---

## 5. 實戰與合作夥伴營運成果

除了基準測試之外，Google DeepMind、Wiz 與 Mandiant 也公布了早期實戰部署的量化成果：

- **Chrome + Google CodeMender：** 將 Gemini Titanium 導入 **CodeMender** 後，已驗證漏洞數量提升 **5 倍**，在 Chromium C++ 程式碼庫中找出 **140 個先前未知的漏洞**，並產出 **>97% 更高品質的修補程式**。
- **Wiz Red Agent 與 Wiz Scan for Good：** 在自主雲端與 Web 滲透測試中，搭載 Gemini Titanium 的 **Wiz Red Agent** 僅用 **15 分鐘**就完成過去需要 **370+ 代理小時**的任務；在 2 小時與 4 小時測試窗口內的漏洞發現率分別達到基準的 **2.35 倍**與 **3.29 倍**。
- **Mandiant Consulting：** 在二進位重建任務中，Mandiant 測得 **99.05% 的位元組級精確重建率**（先前僅 **<1%**）；在模擬企業網路演練中，模型於 **2 小時內**完成一個包含 **9 台電腦、37 個漏洞的網域網路**滲透與測繪。
- **48 小時研究人員預覽：** 在上市前 48 小時的外部研究員預覽期間，Gemini Titanium 協助發現並負責任地揭露了**超過 100 個零日漏洞**。

---

## 6. 給工程與資安團隊的關鍵啟示

1. **以不對稱經濟學扭轉防禦劣勢：** 在 **\$6 / \$30 每百萬 tokens** 的定價下，將 **CodeMender** 或 **Wiz Red Agent** 導入持續整合（CI/CD）與雲端安全態勢驗證已具備經濟可行性，不再受限於一年一次的人工滲透稽核。
2. **工具呼叫效率與準確率同樣關鍵：** 在 PostExploitBench **減少 40%** 工具呼叫、網路靶場調查**減少 16%**，同時在 SecOps 分診**快逾 2.3 倍**，能直接降低生產環境代理迴圈的延遲與 token 消耗。
3. **雙層安全架構正成為雙重用途 AI 的標準範式：** Fairwind Beacon 透過身分驗證、硬體 MFA 與 CISO 簽核，將**不可妥協的絕對紅線（CBRN、防蒸餾）**與**情境相關的防禦能力（漏洞驗證）**明確分離，為未來前沿安全模型的受控釋出立下範本。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-titanium-frontier-cyber-defense/" target="_blank" rel="noopener noreferrer">Advancing frontier cyber defense with Gemini Titanium</a> · <a href="https://deepmind.google/fairwind-program/" target="_blank" rel="noopener noreferrer">The Fairwind Program: Gemini Cyber Models for Defenders</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_titanium_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Titanium Model Evaluation (PDF)</a> · <a href="https://www.wiz.io/blog/gemini-titanium-offensive-security-wiz" target="_blank" rel="noopener noreferrer">Collaborating with Google DeepMind on Gemini Titanium, a frontier cybersecurity model</a> · <a href="https://cloud.google.com/security/codemender" target="_blank" rel="noopener noreferrer">Google Cloud CodeMender</a> · <a href="https://blog.google/innovation-and-ai/technology/safety-security/gemini-4-model-safety-security/" target="_blank" rel="noopener noreferrer">Gemini 4 Model Safety &amp; Security</a></p>
