---
title: "從 450 行 Skill 到 128 庫漏洞掃描 Harness：拆解 Cloudflare security-audit-skill 與雙模型對抗架構"
description: "深入解析 Cloudflare 開源的 security-audit-skill（單元審查、六階段深審、Diff 閘門）如何演進為 VDH + VVS 雙階段漏洞挖掘 Harness，在 145 個儲存庫中將 20,799 筆候選收斂為 7,245 筆高可信漏洞。"
pubDate: 2026-12-11T06:28:08+01:00
category: "安全工程與 Agent 系統"
tags: ["cloudflare", "security-audit", "agent-skills", "vulnerability-harness", "ai-agents", "appsec"]
keywords: ["Cloudflare security-audit-skill", "Agent Skills", "漏洞驗證 Harness", "VDH VVS 管線", "自動化 AppSec", "AI 安全", "DevSecOps", "Agentic AI", "資安架構師", "AI 工程師"]
featured: false
author: "Alex Trinity"
readTime: "13 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "包含 Cloudflare 標誌與漏洞挖掘 Harness 等距插畫的編輯封面圖"
---

如果只是在終端機裡對 Coding Agent 丟下一句「幫我審計這個專案有沒有安全漏洞」，結果往往令人失望：Agent 會快速掃過幾個顯眼的檔案、列出幾條教科書式的 OWASP 泛論，在上下文視窗快被塞滿時草草收尾，甚至把測試夾具或早已緩解的程式路徑誤判成高危漏洞。要讓 AI 真正具備規模化挖掘真實漏洞的能力，關鍵從來不是更換更長的 Prompt，而是設計一套具備狀態控制、確定性驗證與對抗檢查的工程架構。2026 年 6 月 18 日，Cloudflare 資安團隊公開了他們在六週內建置並掃描上百個生產級儲存庫的內部架構，並同步開源了前端入口專案 `cloudflare/security-audit-skill`。

<p class="mfig-source-note"><span class="mfig-source-label">主要來源</span> <a href="https://github.com/cloudflare/security-audit-skill" target="_blank" rel="noopener noreferrer">cloudflare/security-audit-skill</a> · <a href="https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/SKILL.md" target="_blank" rel="noopener noreferrer">skills/security-audit/SKILL.md</a> · <a href="https://blog.cloudflare.com/build-your-own-vulnerability-harness/" target="_blank" rel="noopener noreferrer">Build your own vulnerability harness</a></p>

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/official-cf-blog-card.avif" alt="Cloudflare 官方部落格 Build your own vulnerability harness 文章卡片" width="1200" height="628" loading="eager" /><figcaption>FIG 01 // Cloudflare 官方部落格「Build your own vulnerability harness」發布封面（2026 年 6 月 18 日，作者：Dan Jones、Alexandra Godoi、Grant Bourzikas）。</figcaption></figure>

## 為什麼單純叫 Agent「審計漏洞」會失敗？

大型語言模型（LLM）在單一對話視窗內直接進行安全審計時，會撞上四個結構性失效模式：

1. **注意力衰減與覆蓋率盲區**：當儲存庫超過數千行程式碼，Agent 會傾向閱讀檔名最顯眼或入口點附近的檔案，其餘 80% 的邊緣模組與共用工具函式直接被跳過，且團隊事後完全不知道「到底哪些檔案被真正讀過」。
2. **上下文污染與「假陽性雪崩」**：一旦 Agent 在早期階段推測出某個錯誤的資料流假設，後續的推理就會被自己的歷史訊息綁架，產出大量缺乏實際執行路徑支撐的幻覺報告。
3. **跨模組信任邊界斷裂**：真實漏洞（如 SSRF、權限繞過、反序列化或邊界條件競爭）很少只存在於單一函式內，而是跨越路由解析、Middleware 驗證與底層資料存取層；單次掃描很難在有限視窗內同時維護多層呼叫鏈。
4. **缺乏確定性的驗收標準**：若沒有外部腳本強制檢查報告格式、程式碼行號引用與覆蓋帳本（Coverage Ledger），模型會「口頭宣稱已完成全面審計」，實際上卻漏掉關鍵目錄。

Cloudflare 的解法非常務實：他們先將單一會話的工程紀律濃縮成約 450 行指令與零依賴驗證腳本的開源 Skill（`cloudflare/security-audit-skill`），再以此為基礎，將這套方法論擴展成跨 128 個核心儲存庫（總計觸及 145 個儲存庫）的雙階段艦隊級 Harness。

## 拆解 `cloudflare/security-audit-skill` 的核心設計

`cloudflare/security-audit-skill` 的設計目標是讓任何支援 Agent Skills 規範的 Coding Agent（如 Claude Code、Cursor、Codex 等）都能在開發者本機或 CI 環境中執行可重複、可驗證的安全審查，且整套工具鏈完全採用 **零外部依賴的 Node.js（>= 18）** 腳本實作，不需安裝任何第三方 npm 套件即可啟動。

### 四種運行模式：從互動引導到 CI Diff 閘門

整個 Skill 透過 `SKILL.md` 調度四種明確的運行模式，分別對應不同的研發階段：

| 運行模式 | 觸發場景 | 核心機制與驗證方式 |
| :--- | :--- | :--- |
| **Guidance（互動引導）** | 開發者撰寫新功能或設計 API 時的即時諮詢 | 載入對應領域的攻擊類別指南，針對目前設計提供威脅檢查清單與安全實作建議。 |
| **Full Audit — `Unit Review`（預設）** | 針對整個儲存庫進行靜態深度審計 | 使用 `plan-units.cjs` 將專案切分為有界的工作單元，逐單元審查並記錄覆蓋帳本，最後執行跨單元聚合。 |
| **Full Audit — `Six-Phase Audit`** | 具備測試環境或需動態驗證的高風險目標 | 依序執行偵察、威脅建模、程式碼追蹤、沙盒 PoC 驗證、重試補漏與最終報告六大階段。 |
| **Diff Review（CI PR 閘門）** | Pull Request 合併前的自動化安全把關 | 強制從 Git `base` 分支讀取 `THREAT-MODEL.md`，確保 PR 作者無法透過修改威脅模型來自行關閉或降級安全審查。 |
| **Threat Model Draft** | 新專案或尚未建立安全基線的儲存庫 | 自動繪製系統邊界、資產清單、信任邊界與潛在攻擊面，生成結構化的 `THREAT-MODEL.md` 草案。 |

其中 **Diff Review** 的設計細節尤其值得留意：在傳統 CI 安全檢查中，若規則設定檔與程式碼放在同一個 PR 裡，開發者（或被提示詞注入的 Agent）理論上可以順手修改規則檔來繞過閘門。`security-audit-skill` 明確規定只從受保護的 `base` 分支讀取威脅模型，從架構層面封堵了「球員兼裁判」的風險。

### 七支零依賴 Node.js 腳本與確定性護欄

為了避免 LLM「自己說了算」，Skill 將所有狀態規劃、合併與驗收邏輯抽離到七支 CommonJS（`.cjs`）腳本中，讓模型必須通過程式化的確定性檢查才能進入下一步：

- `advise.cjs`：根據專案語言、框架與檔案特徵，自動推薦本次審計應載入的攻擊面指引。
- `plan-units.cjs`：將大型儲存庫切分為規模可控的審查單元（Units），確保每個單元都能在不塞爆上下文的前提下完成細讀。
- `merge-units.cjs`：彙整各個平行或序列單元的審查結果，建立統一的候選漏洞清單。
- `cross-unit.cjs`：專注於跨單元邊界的資料流與信任傳遞分析，補足單一單元視角看不見的跨檔案漏洞。
- `gate.cjs`：在 Diff Review 模式下計算變更影響範圍，決定是否放行或阻斷 PR。
- `validate-findings.cjs`：驗證每筆發現是否包含精確的檔案路徑、行號範圍、CWE 分類、攻擊前提與可重現步驟，缺一即退回重寫。
- `validate-coverage-ledger.cjs`：核對覆蓋帳本，確保計畫清單中的每一個檔案與模組都有明確的審查紀錄（已審計、已排除原因），杜絕模型「偷懶跳過」。

### 11 份攻擊類別參考文件與雙重安全隔離

Skill 內建了 **11 份攻擊類別參考文件**（涵蓋注入攻擊、認證與授權缺陷、SSRF、密碼學誤用、競態條件、記憶體安全與供應鏈風險等），讓 Agent 在審查特定模組時載入精準的領域知識，而不是依賴泛泛的通用記憶。

在執行安全方面，這套 Skill 嚴格規定了**離線環境變數隔離**與**寫入隔離**：
- **不存取敏感憑證**：在分析階段禁止讀取 `.env`、雲端憑證或生產環境金鑰，防止機密資料外洩至模型日誌。
- **目錄寫入隔離**：所有暫存筆記、PoC 草稿與單元狀態只能寫入 `agents/<id>/scratch/` 隔離目錄，嚴禁在未經授權的情況下修改原始碼或污染主工作區。

實務上，Cloudflare 也觀察到**重複執行的邊際效益**：由於 LLM 採樣具有隨機性，單次執行 `Unit Review` 往往只能捕獲約 60%–70% 的明顯問題；針對核心模組進行二次或三次獨立執行，配合覆蓋帳本與去重機制，雖然會線性增加 Token 成本，卻能穩定撈出隱藏在複雜狀態機裡的深層缺陷。

## 撞上三道高牆：從單機 Skill 走向 128 庫艦隊級 Harness

當 Cloudflare 試圖將這套在單一儲存庫表現亮眼的 Skill，推廣到全公司數百個跨語言（Rust、Go、C、Lua、TypeScript、Python）的核心生產庫時，他們迅速撞上了三道單機 Coding Agent 無法跨越的工程高牆。

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/fig01-skill-to-harness-bridge.zh-hant.svg" alt="展示 cloudflare/security-audit-skill 如何跨越三道工程高牆演進為艦隊級漏洞掃描 Harness 的架構圖" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 從單一會話的 Coding-Agent Skill（4 種運行模式與零依賴 Node.js 驗證器）跨越上下文、持久化與跨庫追蹤三道高牆，擴展至 128 個儲存庫的艦隊級 Harness。</figcaption></figure>

1. **第一道高牆：上下文極限（< 25% 黃金區間）**  
   只要單一會話的上下文使用率超過 25%，模型的推理精準度就會明顯下滑，開始忘記早先讀取的函式簽章。在大型程式碼庫中，單靠單一會話硬撐幾乎注定失敗，必須將任務徹底拆碎為極短生命週期的子任務（Micro-tasks）。
2. **第二道高牆：狀態持久化與靜默限流（Silent Rate-Limiting）**  
   大規模艦隊掃描動輒持續數小時甚至數天，過程中必然遭遇網路波動、容器重啟或 API 限流。最棘手的是，某些模型 API 在高負載時會回傳 HTTP `200 OK`，但串流內容裡夾帶的卻是純文字的限流或過載錯誤訊息。如果系統沒有在 **SQLite** 中以 `(run_id, repo, stage)` 為主鍵持久化每個執行階段的狀態，並針對 `200 OK` 串流內容實作語意級錯誤偵測與斷點續傳，整批掃描就會在半夜靜默毀損。
3. **第三道高牆：跨儲存庫邊界追蹤**  
   Cloudflare 的核心服務是由 128 個以上相互呼叫的微服務與共享函式庫組成。單一儲存庫內的審查無法判斷某個看似無害的 RPC 欄位，是否會在上游閘道器被外部未驗證的 HTTP Header 直接注入。因此，艦隊級 Harness 必須先建立**跨庫符號索引（Cross-repo Symbol Index）與相依圖（Dependency Graph）**。

為了解決這三道高牆，Cloudflare 團隊在短短 **6 週內**打造出一套由外部編排器驅動的雙階段漏洞挖掘 Harness：**VDH（Vulnerability Discovery Harness，漏洞發現系統）** 與 **VVS（Vulnerability Verification System，漏洞驗證系統）**。

## VDH + VVS：異構雙模型對抗交叉驗證架構

這套系統最核心的工程洞見，在於**絕對不讓同一個模型既當礦工又當裁判**。Cloudflare 刻意將整個流水線拆分為兩個獨立階段，並分別指派來自不同家族的異構模型（Model A 與 Model B）來打破「同源偏見（Same-model Bias）」。

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/fig02-vdh-vvs-loop.zh-hant.svg" alt="VDH 與 VVS 雙階段異構模型對抗交叉驗證架構圖" width="960" height="500" loading="lazy" /><figcaption>FIG 03 // Cloudflare 雙階段架構：Stage 1（VDH，模型 A）執行 8 階段持續挖掘迴圈；Stage 2（VVS，模型 B）使用不同模型獨立去重、透過 MCP 結合生產環境判定，並由人工審核 PR 合併。</figcaption></figure>

### Stage 1：VDH（模型 A）的八階段持續挖掘迴圈

VDH 的任務是「寧可多抓、不可漏抓，但必須附上可驗證證據」，由模型 A 驅動八個嚴謹的階段：

- **1. Recon（平行偵察與動態威脅建模）**：系統會同時派出 **3 個平行偵察 Agent** 探索儲存庫架構、依賴關係與入口點，並動態生成威脅模型。僅僅是導入動態威脅建模這項改進，就讓後續驗證階段的**拒絕率從 40% 大幅降至 11%**，同時將**高可信度漏洞比例從 35% 拉升至 58%**。
- **2. Hunt（`unshare` 沙盒與 micro-forks 獵殺）**：獵殺階段運行在 Linux `unshare` 網路與命名空間隔離沙盒中。為了在不污染主線推理的情況下驗證可疑線索，Harness 允許約 **~9% 的執行路徑進行 micro-forks**（輕量分支探索）。特別有趣的是工具使用數據：Agent 幾乎不依賴傳統靜態掃描工具（Semgrep 被呼叫 **0 次**），反而頻繁使用一種名為 **Wishlist（許願清單）** 的機制——當 Agent 發現缺少某種特定語意分析能力時，會直接寫下工具需求，這項功能總計被寫入了 **25,472 次**，成為工程團隊後續擴充 Harness 能力的最佳指標。
- **3. Validate（確定性檢查與獨立對抗 Validator）**：產出的每筆候選漏洞都必須先通過確定性腳本檢查，接著交給一個**完全沒有看過 Hunt 過程的獨立對抗 Validator**。該 Validator 強制要求在**未改動的原始程式碼**上撰寫並成功執行 PoC（概念驗證），同時核對 `git diff` 確認 Agent 沒有「偷偷修改業務邏輯來讓漏洞成立」。
- **4–7. Gapfill / Dedup / Trace / Feedback**：這四個階段負責系統性補漏。若某個模組產出「0 發現」但掃描深度過淺，Feedback 機制會自動將該單元重新排入佇列（Re-queue）並調整探索策略；Trace 階段則順著跨庫符號索引向上下游追查完整影響鏈。
- **8. Report**：輸出標準化的結構化漏洞報告，寫入持久層等待進入第二階段。

### Stage 2：VVS（模型 B）的三階段去重、環境判定與修復閘門

VDH 雖然已經過濾掉大量噪音，但面對上百個儲存庫產出的上萬筆報告，仍存在跨庫重複以及「程式碼理論上可觸發、但生產環境已透過 WAF 或網路策略封死」的情況。因此，Stage 2 切換為完全不同的**模型 B** 執行三階段審查：

1. **倒排索引去重（Inverted-index Deduplication）**：若對 13,841 筆匯入的漏洞進行 $O(N^2)$ 兩兩比對，算力消耗將難以承受。VVS 先透過檔案路徑、函數符號與 CWE 特徵建立倒排索引，只對高度重疊的候選群組進行語意合併，大幅壓低去重成本。
2. **透過 MCP 結合生產環境判定（Adjudication）**：模型 B 透過 **MCP（Model Context Protocol）** 串接 Cloudflare 內部的 Wiki、Jira 工單紀錄、Git 歷史、部署拓樸（Deploy Config）與設定檔。它能判斷某個缺陷是否已經有追蹤中的工單、是否僅存在於已下線的測試環境，或是受到外層控制面的保護，進而給出真實的嚴重度分級。
3. **Fixer 與 `fail → pass` 回歸閘門**：針對確認成立的漏洞，Fixer 會自動撰寫修補程式，並強制通過 **`fail → pass` 測試閘門**——原本的 PoC 必須從「成功觸發失敗/漏洞」轉變為「被正確阻斷且現有單元測試全數通過」。最後，所有 PR 仍須經過 **Human-in-the-Loop（人工審核）** 才能合併進主分支。

## 實戰漏斗數據與「北極星」3 萬行程式碼基準測試

這套架構並非紙上談兵。Cloudflare 公開了掃描 **145 個儲存庫**後的真實累積過濾漏斗數據：

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/official-cf-sankey-funnel.avif" alt="Cloudflare 官方 Sankey 漏洞過濾漏斗圖，顯示 20,799 筆原始候選收斂至 7,245 筆交付團隊的漏洞" width="1400" height="1001" loading="lazy" /><figcaption>FIG 04 // Cloudflare 官方累積過濾漏斗：VDH 產出 20,799 筆候選 → 12,057 筆通過驗證 → VVS 匯入 13,841 筆 → 7,245 筆分派給團隊（41 Critical、777 High、6,427 Medium/Low）。來源：Cloudflare Blog。</figcaption></figure>

從圖中的漏斗轉折可以看出這套雙階段過濾的威力：
- **VDH 原始產出**：共挖掘出 **20,799 筆**候選漏洞。
- **VDH 內部驗證後**：經過確定性檢查與未改動程式碼 PoC 驗證，收斂為 **12,057 筆**有效漏洞。
- **VVS 匯入總量**：連同歷史掃描與跨庫關聯，共有 **13,841 筆**進入 VVS 進行去重與 MCP 環境判定。
- **最終交付團隊（Triaged to Teams）**：共分派 **7,245 筆**高可信度真實漏洞給對應研發團隊，包含 **41 筆 Critical（嚴重）**、**777 筆 High（高危）** 與 **6,427 筆 Medium/Low（中低危）**。

在速度與交付節奏上，Cloudflare 也以一個內部稱為「北極星（North Star）」的 **30,000 行程式碼（30K LOC）** 基準專案進行實測：
- **初篩階段（3–4 小時）**：完成全庫掃描並產出約 **100 筆**候選發現。
- **壓縮與驗證（3 小時）**：透過對抗驗證與去重，收斂至 **80 筆**確認成立的漏洞。
- **自動修復與 PR 生成（每筆平均 5 分鐘）**：Fixer 針對可修補項目生成補丁並通過 `fail → pass` 測試。
- **端到端總耗時（14 小時）**：從啟動掃描到交付完整 PR 審查清單僅需 **14 小時**。最終其中 **10 筆高危漏洞在 5 天內修復上線**，其餘 **70 筆潛在漏洞則在 15–20 天內陸續完成發布**。

## 給工程團隊的實戰啟示

拆解完 Cloudflare 從 450 行 Skill 到 128 庫艦隊級 Harness 的演進歷程，有四條經驗可以直接套用到任何正在導入 AI 安全審計的團隊：

1. **從 `cloudflare/security-audit-skill` 起步，不要一開始就重造輪子**：對於中小型團隊或單一儲存庫，先導入開源 Skill 的 `Unit Review` 與 `Diff Review`（特別是從 `base` 分支讀取 `THREAT-MODEL.md` 的機制），就能以極低成本建立可驗證的 CI 安全閘門。
2. **把「上下文 < 25%」當成硬性架構紅線**：不要試圖把整個專案塞進單一對話。用 `plan-units.cjs` 或類似的切分腳本將工作切成微任務，並強制維護覆蓋帳本。
3. **永遠用確定性腳本與 PoC 約束模型**：LLM 非常擅長「編造看似合理的漏洞故事」，唯有要求對抗 Validator 在未改動的程式碼上跑通 PoC，並用 `fail → pass` 閘門驗收修復，才能把幻覺率壓到工程團隊願意買單的水準。
4. **善用異構模型與環境上下文（MCP）**：單靠原始碼往往無法判斷漏洞的真實風險；將生產環境的設定、部署拓樸與歷史工單透過 MCP 餵給第二個不同家族的模型進行對抗判定，是解決「假陽性疲勞」最有效的手段。

<p class="mfig-source-note"><span class="mfig-source-label">參考連結</span> <a href="https://github.com/cloudflare/security-audit-skill" target="_blank" rel="noopener noreferrer">cloudflare/security-audit-skill</a> · <a href="https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/SKILL.md" target="_blank" rel="noopener noreferrer">skills/security-audit/SKILL.md</a> · <a href="https://blog.cloudflare.com/build-your-own-vulnerability-harness/" target="_blank" rel="noopener noreferrer">Build your own vulnerability harness</a></p>
